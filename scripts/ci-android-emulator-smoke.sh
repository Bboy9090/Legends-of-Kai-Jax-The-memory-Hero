#!/usr/bin/env bash
# Isolated, fail-closed emulator install/launch smoke for a debug-only Kai-Jax APK.
# This is not a visual/gameplay certification or a production release operation.
set -euo pipefail

EXPECTED_PACKAGE="com.bobbyblanco.legendsofkaijax"
ACTIVITY="${EXPECTED_PACKAGE}/.MainActivity"
AVD="kaijax_smoke_api35"
SYSTEM_IMAGE="system-images;android-35;google_apis;x86_64"

PREFLIGHT_ONLY="${1:-}"
if [[ "$PREFLIGHT_ONLY" == "--preflight" ]]; then
  APK=""
else
  APK="${1:?Pass exact debug APK path}"
  if [[ ! -s "$APK" ]]; then
    echo "BLOCKED: APK is missing or empty at $APK" >&2
    exit 38
  fi
fi

# Report ALL missing tools explicitly rather than allowing 'set -e' to exit
# silently on a command -v check. This is a real environment qualification.
missing=0
for tool in sdkmanager avdmanager emulator adb timeout sha256sum; do
  if command -v "$tool" >/dev/null 2>&1; then
    printf 'EMULATOR_TOOL_OK %s=%s\\n' "$tool" "$(command -v "$tool")"
  else
    printf 'BLOCKED: required Android emulator tool unavailable: %s\\n' "$tool" >&2
    missing=1
  fi
done
if [[ "$missing" != 0 ]]; then
  exit 40
fi
if [[ ! -e /dev/kvm ]]; then
  echo "BLOCKED: this hosted runner has no /dev/kvm; cannot qualify hardware-accelerated emulator" >&2
  exit 41
fi
if [[ ! -r /dev/kvm || ! -w /dev/kvm ]]; then
  echo "BLOCKED: /dev/kvm exists but is not readable/writable by this runner user" >&2
  ls -l /dev/kvm >&2
  exit 41
fi
echo "ANDROID_EMULATOR_PREFLIGHT_PASS"
if [[ "$PREFLIGHT_ONLY" == "--preflight" ]]; then
  exit 0
fi

# Pin a known API level for an independent install/launch smoke; API 36 compatibility
# and physical-device performance remain separate release gates.
# Existing hosted-runner SDK licenses should already be accepted; fail visibly otherwise.
sdkmanager --licenses </dev/null >/dev/null
sdkmanager --install "$SYSTEM_IMAGE"

# Android's Java AVD manager and native emulator otherwise sometimes resolve
# different user homes on ephemeral GitHub runners.
export ANDROID_USER_HOME="$HOME/.android"
export ANDROID_SDK_HOME="$HOME"
export ANDROID_AVD_HOME="$ANDROID_USER_HOME/avd"
mkdir -p "$ANDROID_AVD_HOME"
echo "ANDROID_AVD_HOME=$ANDROID_AVD_HOME"
printf 'no\n' | avdmanager create avd --force --name "$AVD" --package "$SYSTEM_IMAGE" --device "pixel_5"
if [[ ! -s "$ANDROID_AVD_HOME/$AVD.ini" ]]; then
  echo "BLOCKED: AVD manager did not create $ANDROID_AVD_HOME/$AVD.ini" >&2
  find "$HOME/.android" -maxdepth 3 -name "*.ini" -print >&2 || true
  exit 46
fi
if ! emulator -list-avds | grep -Fxq "$AVD"; then
  echo "BLOCKED: created AVD is not discoverable by emulator binary" >&2
  emulator -list-avds >&2
  exit 47
fi
echo "ANDROID_AVD_DISCOVERY_PASS"

LOGDIR="$(mktemp -d)"
EMU_PID=""
cleanup() {
  local result=$?
  if [[ "$result" != 0 ]]; then
    echo "EMULATOR_FAILURE_EXIT_CODE=$result" >&2
    echo "EMULATOR_LOG_LAST_120_LINES_BEGIN" >&2
    tail -120 "$LOGDIR/emulator.log" >&2 || true
    echo "EMULATOR_LOG_LAST_120_LINES_END" >&2
    adb devices -l >&2 || true
    # Distinguish "emulator process died" from "adb lost a live emulator".
    if [[ -n "$EMU_PID" ]] && kill -0 "$EMU_PID" 2>/dev/null; then
      echo "EMULATOR_PROCESS_ALIVE_AT_FAILURE=true pid=$EMU_PID" >&2
    else
      wait "$EMU_PID" 2>/dev/null; echo "EMULATOR_PROCESS_ALIVE_AT_FAILURE=false exit=$?" >&2
    fi
    free -m >&2 || true
    sudo -n dmesg 2>/dev/null | grep -iE "out of memory|oom-kill|killed process" | tail -5 >&2 || true
  fi
  if [[ -n "$EMU_PID" ]]; then
    adb -e emu kill >/dev/null 2>&1 || true
    kill "$EMU_PID" >/dev/null 2>&1 || true
  fi
  adb kill-server >/dev/null 2>&1 || true
  rm -rf "$LOGDIR"
}
trap cleanup EXIT

# Capture the selected rendering mode and boot diagnostics; keep failure
# evidence in Actions logs even if the ephemeral workspace is destroyed.
# A second emulator session in the same job (upgrade-from-stale) previously
# inherited the first session's adb server and went "offline" (run 47426470616).
# Start every session on a fresh adb server.
adb kill-server >/dev/null 2>&1 || true
adb start-server >/dev/null
emulator -avd "$AVD" -no-window -no-audio -no-snapshot -no-boot-anim -gpu swiftshader -memory 2048 -partition-size 6144 >"$LOGDIR/emulator.log" 2>&1 &
EMU_PID=$!
echo "EMULATOR_PROCESS_PID=$EMU_PID"
connected=""
for attempt in $(seq 1 90); do
  if ! kill -0 "$EMU_PID" 2>/dev/null; then
    echo "FAILED: emulator process exited before ADB connection" >&2
    exit 44
  fi
  if adb devices | grep -Eq "^emulator-[0-9]+[[:space:]]+device$"; then
    connected=1
    echo "ANDROID_EMULATOR_ADB_CONNECTED_PASS"
    break
  fi
  sleep 2
done
if [[ "$connected" != 1 ]]; then
  echo "BLOCKED: ADB did not connect to running emulator within 180 seconds" >&2
  exit 45
fi
BOOTED=""
for attempt in $(seq 1 120); do
  if [[ "$(adb -e shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" == "1" ]]; then
    BOOTED=1
    break
  fi
  kill -0 "$EMU_PID"
  sleep 3
done
if [[ "$BOOTED" != 1 ]]; then
  echo "BLOCKED: emulator did not finish booting within 360 seconds" >&2
  tail -80 "$LOGDIR/emulator.log" >&2
  exit 42
fi
adb -e shell input keyevent 82 || true
adb -e logcat -c

# Negative control before install prevents a false pass from a preloaded package.
if adb -e shell pm path "$EXPECTED_PACKAGE" | grep -q '^package:'; then
  echo "INVALID: target package was unexpectedly preinstalled" >&2
  exit 43
fi
# Upgrade-from-stale-shell mode: prime the emulator with an older APK so its
# WebView boots, registers any service worker and caches its frontend, then
# install the candidate over it. The identity check must still see THIS head.
# Run an adb command; on a dropped transport ("error: closed" / "device offline",
# seen in run 47424954944 right after the stale-shell launch) reconnect and retry,
# at most 3 attempts, then fail closed. Non-transport errors fail immediately.
adb_transport_retry() {
  local out="" attempt booted="" boot_attempt
  for attempt in 1 2 3; do
    if out="$(adb -e "$@" 2>&1)"; then
      printf '%s\n' "$out"
      return 0
    fi
    printf '%s\n' "$out" >&2
    if [[ "$out" != *"error: closed"* && "$out" != *"device offline"* && "$out" != *"no devices/emulators"* ]]; then
      return 1
    fi
    echo "ADB_TRANSPORT_INTERRUPTED cmd=$1 attempt=$attempt" >&2
    [[ "$attempt" == 3 ]] && { echo "BLOCKED: ADB transport reconnect attempts exhausted" >&2; return 1; }
    if ! kill -0 "$EMU_PID" 2>/dev/null; then
      echo "FAILED: emulator process exited before ADB reconnect" >&2
      return 1
    fi
    adb reconnect offline >&2 || true
    adb connect 127.0.0.1:5555 >&2 || true
    timeout 60 adb -e wait-for-device || { echo "BLOCKED: ADB did not reconnect within 60 seconds" >&2; return 1; }
    booted=""
    for boot_attempt in $(seq 1 30); do
      if [[ "$(adb -e shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" == "1" ]]; then
        booted=1
        break
      fi
      kill -0 "$EMU_PID" 2>/dev/null || { echo "FAILED: emulator process exited during boot poll" >&2; return 1; }
      sleep 2
    done
    [[ "$booted" == 1 ]] || { echo "BLOCKED: not boot-complete within 60 seconds after reconnect" >&2; return 1; }
  done
}

if [[ -n "${KAIJAX_STALE_APK:-}" ]]; then
  test -s "$KAIJAX_STALE_APK"
  adb_transport_retry install -t "$KAIJAX_STALE_APK"
  adb_transport_retry shell am start -W -n "$ACTIVITY" | grep -q 'Status: ok'
  sleep "${KAIJAX_STALE_SETTLE_SECONDS:-25}"
  adb_transport_retry shell am force-stop "$EXPECTED_PACKAGE"
  echo "ANDROID_STALE_SHELL_PRIMED=$KAIJAX_STALE_APK"
  export KAIJAX_INSTALL_MODE=upgrade
else
  export KAIJAX_INSTALL_MODE=clean
fi
adb_transport_retry install -r -t "$APK"
echo "ANDROID_INSTALL_MODE=$KAIJAX_INSTALL_MODE"
adb -e shell pm path "$EXPECTED_PACKAGE" | grep -q '^package:'
echo "ANDROID_APK_INSTALL_PASS"

assert_started() {
  local run="$1"
  local output=""
  local launched=""
  for attempt in 1 2 3; do
    if output="$(adb -e shell am start -W -n "$ACTIVITY" 2>&1)"; then
      launched=1
      break
    fi
    printf '%s\n' "$output" >&2
    if [[ "$output" != *"error: closed"* && "$output" != *"device offline"* ]]; then
      echo "FAILED: Activity Manager returned a non-transport launch error" >&2
      return 1
    fi
    echo "ADB_TRANSPORT_INTERRUPTED run=$run attempt=$attempt; reconnecting before re-qualifying launch" >&2
    if [[ "$attempt" == 3 ]]; then
      echo "BLOCKED: maximum ADB transport reconnect attempts exhausted" >&2
      return 1
    fi
    adb reconnect offline >&2 || true
    if ! timeout 90 adb -e wait-for-device; then
      echo "BLOCKED: ADB did not reconnect within 90 seconds" >&2
      return 1
    fi
    if [[ "$(adb -e shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" != 1 ]]; then
      echo "BLOCKED: Android did not remain boot-complete after reconnect" >&2
      return 1
    fi
  done
  if [[ "$launched" != 1 ]]; then
    echo "FAILED: no verified Activity Manager launch" >&2
    return 1
  fi
  printf '%s\n' "$output"
  grep -q 'Status: ok' <<<"$output" || { echo "FAILED: Activity Manager launch failed" >&2; return 1; }
  sleep 20
  local pid="" pid_out=""
  if pid_out="$(adb_transport_retry shell pidof "$EXPECTED_PACKAGE" 2>/dev/null)"; then
    pid="$(tr -d '\r\n' <<<"$pid_out")"
  fi
  if [[ -z "$pid" ]]; then
    if [[ "$(adb -e get-state 2>/dev/null | tr -d '\r')" != device ]]; then
      echo "BLOCKED: ADB transport lost after launch run=$run; app liveness UNKNOWN (no app verdict)" >&2
      adb devices -l >&2 || true
      return 1
    fi
    echo "FAILED: app process exited after launch run=$run (transport healthy)" >&2
    echo "ANDROID_CRASH_BUFFER_BEGIN" >&2
    adb -e logcat -b crash -d -v brief >&2 || true
    echo "ANDROID_CRASH_BUFFER_END" >&2
    echo "ANDROID_APP_LOG_TAIL_BEGIN" >&2
    adb -e logcat -d -v brief 2>/dev/null \
      | grep -E "$EXPECTED_PACKAGE|AndroidRuntime|chromium|cr_|Capacitor|ActivityManager: (Process|Killing|Start proc)|lowmemorykiller" \
      | tail -120 >&2 || true
    echo "ANDROID_APP_LOG_TAIL_END" >&2
    return 1
  fi
  local crash_log
  if ! crash_log="$(adb -e logcat -d -v brief 2>&1)"; then
    echo "BLOCKED: could not retrieve Android crash evidence" >&2
    printf '%s\n' "$crash_log" >&2
    return 1
  fi
  if printf '%s\n' "$crash_log" | grep -E 'FATAL EXCEPTION|Fatal signal' | grep -F "$EXPECTED_PACKAGE"; then
    echo "FAILED: fatal log event associated with package" >&2
    return 1
  fi
  echo "ANDROID_LAUNCH_${run}_PASS pid=$pid"
}

assert_started FIRST
adb -e shell am force-stop "$EXPECTED_PACKAGE"
adb -e logcat -c
assert_started RELAUNCH
if [[ "${KAIJAX_NATIVE_IDENTITY_QA:-0}" == 1 ]]; then
  # This queries the actual Android WebView DOM through DevTools. A running
  # process, plausible screenshot or matched package name is NOT sufficient.
  python3 scripts/ci-verify-native-webview-identity.py apps/web/dist/index.html
  if [[ -n "${KAIJAX_IDENTITY_SCREENSHOT_PATH:-}" ]]; then
    mkdir -p "$(dirname "$KAIJAX_IDENTITY_SCREENSHOT_PATH")"
    adb -e exec-out screencap -p > "$KAIJAX_IDENTITY_SCREENSHOT_PATH"
    python3 scripts/ci-verify-emulator-png.py "$KAIJAX_IDENTITY_SCREENSHOT_PATH"
    echo "NATIVE_IDENTITY_SCREENSHOT_CAPTURE_PASS"
  fi
fi
if [[ "${KAIJAX_INPUT_LIFECYCLE_QA:-0}" == 1 ]]; then
  bash scripts/ci-android-input-lifecycle.sh
fi
adb -e shell screencap -p /sdcard/kaijax-smoke.png
adb -e pull /sdcard/kaijax-smoke.png "$LOGDIR/kaijax-smoke.png" >/dev/null
test -s "$LOGDIR/kaijax-smoke.png"
sha256sum "$LOGDIR/kaijax-smoke.png"
if [[ -n "${KAIJAX_SCREENSHOT_EVIDENCE_PATH:-}" ]]; then
  # The screenshot is from a clean disposable emulator, not a user's device.
  # Copy it out of the auto-deleted scratch directory for CI visual review.
  mkdir -p "$(dirname "$KAIJAX_SCREENSHOT_EVIDENCE_PATH")"
  cp "$LOGDIR/kaijax-smoke.png" "$KAIJAX_SCREENSHOT_EVIDENCE_PATH"
  cmp "$LOGDIR/kaijax-smoke.png" "$KAIJAX_SCREENSHOT_EVIDENCE_PATH"
  echo "SCREENSHOT_EVIDENCE_PRESERVED=true"
fi
echo "SCREENSHOT_CAPTURED_FOR_EPHEMERAL_CI_EVIDENCE=true"
echo "GAMEPLAY_QUALIFIED=false"
echo "VISUAL_CORRECTNESS_QUALIFIED=false"
echo "PHYSICAL_DEVICE_QUALIFIED=false"
echo "PUBLISHED=false"
