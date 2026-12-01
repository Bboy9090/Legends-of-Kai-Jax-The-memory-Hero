#!/usr/bin/env bash
# Isolated, fail-closed emulator install/launch smoke for a debug-only Kai-Jax APK.
# This is not a visual/gameplay certification or a production release operation.
set -euo pipefail

EXPECTED_PACKAGE="com.bobbyblanco.legendsofkaijax"
ACTIVITY="${EXPECTED_PACKAGE}/.MainActivity"
AVD="kaijax_smoke_aosp_api35"
SYSTEM_IMAGE="system-images;android-35;default;x86_64"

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
  fi
  if [[ -n "$EMU_PID" ]]; then
    adb -e emu kill >/dev/null 2>&1 || true
    kill "$EMU_PID" >/dev/null 2>&1 || true
  fi
  rm -rf "$LOGDIR"
}
trap cleanup EXIT

# Capture the selected rendering mode and boot diagnostics; keep failure
# evidence in Actions logs even if the ephemeral workspace is destroyed.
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
adb -e install -r -t "$APK"
adb -e shell pm path "$EXPECTED_PACKAGE" | grep -q '^package:'
echo "ANDROID_APK_INSTALL_PASS"

assert_started() {
  local run="$1"
  local output
  output="$(adb -e shell am start -W -n "$ACTIVITY" 2>&1)"
  printf '%s\n' "$output"
  grep -q 'Status: ok' <<<"$output" || { echo "FAILED: Activity Manager launch failed" >&2; return 1; }
  sleep 20
  echo "ANDROID_AFTER_LAUNCH_ADB_STATE_BEGIN"
  timeout 15 adb devices -l || { echo "BLOCKED: ADB enumeration hung after Activity launch" >&2; return 1; }
  echo "ANDROID_AFTER_LAUNCH_ADB_STATE_END"
  local pid="" probe_status=0
  # A 500+ MiB APK may leave the software-rendered CI emulator busy after
  # Activity startup. Require a real package PID; classify ADB stalls separately.
  for attempt in 1 2 3; do
    echo "ANDROID_PID_PROBE attempt=$attempt"
    if pid="$(timeout 35 adb -e shell pidof "$EXPECTED_PACKAGE")"; then
      pid="$(printf '%s' "$pid" | tr -d '\r')"
      if [[ -n "$pid" ]]; then break; fi
      echo "ANDROID_PID_ABSENT attempt=$attempt" >&2
    else
      probe_status=$?
      echo "BLOCKED: ADB pidof failed or timed out (exit=$probe_status) attempt=$attempt" >&2
      timeout 10 adb devices -l >&2 || true
    fi
    if [[ "$attempt" != 3 ]]; then sleep 3; fi
  done
  if [[ -z "$pid" ]]; then
    echo "FAILED_OR_BLOCKED: app process was not verifiably alive after three real PID probes" >&2
    return 1
  fi
  local crash_log
  if ! crash_log="$(timeout 45 adb -e logcat -d -v brief)"; then
    echo "BLOCKED: ADB disconnected or logcat timed out after Activity launch" >&2
    return 1
  fi
  if grep -E 'FATAL EXCEPTION|Fatal signal' <<<"$crash_log" | grep -F "$EXPECTED_PACKAGE"; then
    echo "FAILED: fatal log event associated with package" >&2
    return 1
  fi
  echo "ANDROID_LAUNCH_${run}_PASS pid=$pid"
}

assert_started FIRST

# Real Android screen transition checks, not mocked React or synthetic DOM.
# A WebView that fails to expose its text to Android accessibility will fail
# this gate as unverified rather than being awarded a visual pass.
capture_hierarchy() {
  local screen="$1"
  local remote="/sdcard/kai-jax-$screen.xml"
  local local_file="$LOGDIR/kai-jax-$screen.xml"
  local result=0
  # WebView accessibility may populate after the native Activity launches.
  # Retry only real Android dumps; never substitute expected text or fixtures.
  for attempt in 1 2 3 4 5 6; do
    echo "ANDROID_UI_DUMP_REQUEST screen=$screen attempt=$attempt"
    if ! timeout 40 adb -e shell uiautomator dump "$remote"; then
      echo "BLOCKED: UIAutomator timed out or lost ADB on $screen attempt=$attempt" >&2
      adb devices -l >&2 || true
      return 67
    fi
    if ! timeout 25 adb -e pull "$remote" "$local_file" >/dev/null; then
      echo "BLOCKED: could not retrieve real Android UI hierarchy for $screen" >&2
      return 68
    fi
    test -s "$local_file" || { echo "BLOCKED: empty Android UI dump ($screen)" >&2; return 69; }
    if python3 scripts/ci-android-ui-hierarchy.py "$screen" "$local_file"; then
      echo "ANDROID_UI_ACCESSIBLE_SCREEN_CONFIRMED screen=$screen attempts=$attempt"
      return 0
    else
      result=$?
    fi
    if [[ "$result" != 66 ]]; then
      echo "FAILED: invalid UI hierarchy or unexpected assertion error ($result)" >&2
      return "$result"
    fi
    if [[ "$attempt" != 6 ]]; then sleep 3; fi
  done
  echo "BLOCKED: expected $screen controls absent after six real hierarchy dumps" >&2
  timeout 15 adb -e shell dumpsys window | grep -E "mCurrentFocus|mFocusedApp" | head -12 >&2 || true
  timeout 15 adb -e shell dumpsys activity activities | grep -E "topResumedActivity|mResumedActivity" | head -12 >&2 || true
  return 66
}
capture_hierarchy title
adb -e shell input keyevent 66
sleep 8
capture_hierarchy menu
echo "ANDROID_TITLE_TO_MENU_REAL_INPUT_PASS"

# Main menu starts at CONTINUE (index 0); TRAINING is index 3.
# Send real Android D-pad events to the active WebView. Check the resulting
# adventure HUD, not a hardcoded navigation success.
for key in 1 2 3; do
  timeout 15 adb -e shell input keyevent 20
  sleep 1
done
timeout 15 adb -e shell input keyevent 66
sleep 12
capture_hierarchy training
echo "ANDROID_MENU_TO_TRAINING_REAL_INPUT_PASS"

adb -e shell am force-stop "$EXPECTED_PACKAGE"
adb -e logcat -c
assert_started RELAUNCH
adb -e shell screencap -p /sdcard/kaijax-smoke.png
adb -e pull /sdcard/kaijax-smoke.png "$LOGDIR/kaijax-smoke.png" >/dev/null
test -s "$LOGDIR/kaijax-smoke.png"
sha256sum "$LOGDIR/kaijax-smoke.png"
echo "SCREENSHOT_CAPTURED_FOR_EPHEMERAL_CI_EVIDENCE=true"
echo "GAMEPLAY_QUALIFIED=false"
echo "VISUAL_CORRECTNESS_QUALIFIED=false"
echo "PHYSICAL_DEVICE_QUALIFIED=false"
echo "PUBLISHED=false"
