#!/usr/bin/env bash
# Android input/lifecycle QA. Executed only after the same APK passes
# real install, first launch, force-stop, relaunch and process checks.
# ADB input delivery is not proof of in-game gameplay or rendered correctness.
set -euo pipefail

PACKAGE="com.bobbyblanco.legendsofkaijax"
ACTIVITY="$PACKAGE/.MainActivity"
ADB_BIN="${KAIJAX_ADB_BIN:-adb}"
SLEEP_BIN="${KAIJAX_SLEEP_BIN:-sleep}"
adb_call() { "$ADB_BIN" -e "$@"; }

require_live_process() {
  local observed
  if ! observed="$(adb_call shell pidof "$PACKAGE" 2>/dev/null)" || [[ -z "${observed//[[:space:]]/}" ]]; then
    echo "INPUT_LIFECYCLE_FAIL: package process not verifiably alive" >&2
    return 1
  fi
  printf 'INPUT_LIFECYCLE_PROCESS_PRESENT pid=%s\n' "$observed"
}

require_live_process
# Each ADB input must return success; this establishes OS injection only.
adb_call shell input tap 540 1900
adb_call shell input swipe 300 1780 470 1600 350
echo "ANDROID_TOUCH_INJECTION_PASS"

# Pressing HOME backgrounds the app. A genuine Activity Manager resume is
# then required; no canned success output is accepted.
adb_call shell input keyevent KEYCODE_HOME
"$SLEEP_BIN" 2
local_output=""
if ! local_output="$(adb_call shell am start -W -n "$ACTIVITY" 2>&1)"; then
  echo "INPUT_LIFECYCLE_FAIL: foreground resume command failed" >&2
  printf '%s\n' "$local_output" >&2
  exit 1
fi
printf '%s\n' "$local_output"
if ! grep -q 'Status: ok' <<< "$local_output"; then
  echo "INPUT_LIFECYCLE_FAIL: Activity Manager did not acknowledge resume" >&2
  exit 1
fi
"$SLEEP_BIN" 10
require_live_process
echo "ANDROID_BACKGROUND_FOREGROUND_RESUME_PASS"

# Require usable memory diagnostics, but record—not invent—memory metrics.
meminfo=""
if ! meminfo="$(adb_call shell dumpsys meminfo "$PACKAGE" 2>&1)"; then
  echo "INPUT_LIFECYCLE_FAIL: could not collect process memory report" >&2
  printf '%s\n' "$meminfo" >&2
  exit 1
fi
if ! grep -Eq 'TOTAL[[:space:]]+PSS|TOTAL PSS:|TOTAL[[:space:]]+[0-9]+' <<< "$meminfo"; then
  echo "INPUT_LIFECYCLE_FAIL: memory report missing total PSS" >&2
  exit 1
fi
printf '%s\n' "$meminfo" | grep -E 'TOTAL[[:space:]]+PSS|TOTAL PSS:|TOTAL[[:space:]]+[0-9]+' | head -3
echo "ANDROID_PROCESS_MEMORY_REPORT_PASS"

crashlog=""
if ! crashlog="$(adb_call logcat -d -v brief 2>&1)"; then
  echo "INPUT_LIFECYCLE_FAIL: Android crash/ANR evidence unavailable" >&2
  exit 1
fi
if printf '%s\n' "$crashlog" | grep -E 'FATAL EXCEPTION|Fatal signal|ANR in ' | grep -F "$PACKAGE"; then
  echo "INPUT_LIFECYCLE_FAIL: package crash/ANR reported" >&2
  exit 1
fi
echo "ANDROID_LIFECYCLE_CRASH_LOG_CHECK_PASS"
echo "TOUCH_INJECTION_VERIFIED=true"
echo "GAMEPLAY_RESPONSE_VERIFIED=false"
echo "FRAME_TIMING_VERIFIED=false"
echo "VISUAL_CORRECTNESS_VERIFIED=false"
