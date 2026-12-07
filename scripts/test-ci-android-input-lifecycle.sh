#!/usr/bin/env bash
# Isolated command-interface fixtures: no real emulator is implied by these tests.
set -euo pipefail
cd "$(dirname "$0")/.."
SCRIPT="$PWD/scripts/ci-android-input-lifecycle.sh"
bash -n "$SCRIPT"
DIR="$(mktemp -d)"
trap 'rm -rf "$DIR"' EXIT
cat > "$DIR/fake-adb" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
[[ "$1" == "-e" ]] || exit 71
shift
case "$*" in
  "shell pidof com.bobbyblanco.legendsofkaijax")
    if [[ "${QA_CASE:-ok}" == "no_process" ]]; then exit 1; fi
    echo 5432 ;;
  "shell input tap "*|"shell input swipe "*|"shell input keyevent KEYCODE_HOME")
    exit 0 ;;
  "shell am start -W -n "*)
    if [[ "${QA_CASE:-ok}" == "bad_resume" ]]; then echo "Status: failed"; else echo "Status: ok"; fi ;;
  "shell dumpsys meminfo "*)
    if [[ "${QA_CASE:-ok}" == "no_meminfo" ]]; then echo "No process"; else echo "TOTAL PSS: 12345"; fi ;;
  "logcat -d -v brief")
    if [[ "${QA_CASE:-ok}" == "crash" ]]; then
      echo "FATAL EXCEPTION: com.bobbyblanco.legendsofkaijax"
    else echo "system boot completed"; fi ;;
  *) echo "UNEXPECTED_FAKE_ADB_COMMAND: $*" >&2; exit 70 ;;
esac
EOF
chmod +x "$DIR/fake-adb"
export KAIJAX_ADB_BIN="$DIR/fake-adb"
export KAIJAX_SLEEP_BIN=true
QA_CASE=ok bash "$SCRIPT" > "$DIR/pass.log"
grep -q "ANDROID_BACKGROUND_FOREGROUND_RESUME_PASS" "$DIR/pass.log"
grep -q "GAMEPLAY_RESPONSE_VERIFIED=false" "$DIR/pass.log"
echo "FIXTURE_POSITIVE_PASS"

for case_name in no_process bad_resume no_meminfo crash; do
  if QA_CASE="$case_name" bash "$SCRIPT" >"$DIR/$case_name.log" 2>&1; then
    echo "TEST_FAILURE: negative fixture $case_name passed incorrectly" >&2
    exit 1
  fi
  grep -q "INPUT_LIFECYCLE_FAIL" "$DIR/$case_name.log"
  echo "FIXTURE_EXPECTED_FAILURE_PASS case=$case_name"
done
echo "ANDROID_INPUT_LIFECYCLE_FIXTURES_5_OF_5_PASS"
