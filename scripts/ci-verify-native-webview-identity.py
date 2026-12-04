#!/usr/bin/env python3
"""Verify the ACTUAL running Android WebView loads the expected APK web lane.

This runs only against an isolated, fresh hosted emulator and a debuggable
Capacitor APK. It uses DevTools Runtime.evaluate, NOT a guessed screenshot,
mock HTML or a local browser. Any absent debugger or mismatch fails closed.
"""
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path
from urllib.request import urlopen


PACKAGE = "com.bobbyblanco.legendsofkaijax"
EXPECTED_MARKER = "apps/web"


def adb(*args, timeout=20):
    return subprocess.run(["adb", "-e", *args], text=True,
                          check=True, capture_output=True,
                          timeout=timeout).stdout.strip()


def main():
    if len(sys.argv) != 2:
        raise RuntimeError("Expected exact Vite dist/index.html path")
    html = Path(sys.argv[1]).read_text(encoding="utf-8")
    match = re.search(r"/assets/index-[A-Za-z0-9_-]+\.js", html)
    if not match:
        raise RuntimeError("Exact bundle index has no hashed script URL")
    expected_script = match.group()
    pid = adb("shell", "pidof", PACKAGE).split()[0]
    if not pid.isdigit():
        raise RuntimeError("No confirmed native game process PID")

    unix = adb("shell", "cat", "/proc/net/unix")
    socket_name = f"webview_devtools_remote_{pid}"
    if socket_name not in unix:
        raise RuntimeError(
            "BLOCKED: actual running package has no WebView DevTools socket "
            + socket_name
        )
    adb("forward", "tcp:9333", "localabstract:" + socket_name)
    try:
        import websocket
        debug_url = "http://127.0.0.1:9333/json/list"
        deadline = time.monotonic() + 75
        last_problem = "no targets"
        while time.monotonic() < deadline:
            try:
                with urlopen(debug_url, timeout=4) as response:
                    targets = json.load(response)
                for target in targets:
                    if not target.get("webSocketDebuggerUrl"):
                        continue
                    ws = websocket.create_connection(
                        target["webSocketDebuggerUrl"], timeout=8,
                        origin="http://127.0.0.1:9333",
                    )
                    try:
                        expr = """(async () => ({
                          marker: document.querySelector('meta[name="kai-jax-source-lane"]')?.content ?? null,
                          title: document.title,
                          script: document.querySelector('script[type="module"][src]')?.getAttribute('src') ?? null,
                          runnerLoaded: typeof window.runnerStore?.getState === 'function',
                          origin: location.origin,
                          serviceWorkerCount: 'serviceWorker' in navigator
                            ? (await navigator.serviceWorker.getRegistrations()).length : 0
                        }))()"""
                        ws.send(json.dumps({
                            "id": 17, "method": "Runtime.evaluate",
                            "params": {
                                "expression": expr, "awaitPromise": True,
                                "returnByValue": True,
                            },
                        }))
                        response = None
                        for _ in range(30):
                            event = json.loads(ws.recv())
                            if event.get("id") == 17:
                                response = event
                                break
                        if response is None or "error" in response or response.get("result", {}).get("exceptionDetails"):
                            raise RuntimeError("CDP frontend evaluation returned error: " + str(response)[:500])
                        data = response["result"]["result"].get("value")
                        if not isinstance(data, dict):
                            raise RuntimeError("No native browser DOM identity payload")
                        if data.get("marker") != EXPECTED_MARKER:
                            raise RuntimeError("FRONTEND_IDENTITY_MISMATCH: native marker="
                                               + repr(data.get("marker"))
                                               + "; expected apps/web")
                        if data.get("script") != expected_script:
                            raise RuntimeError("FRONTEND_SCRIPT_MISMATCH: native loaded "
                                               + repr(data.get("script"))
                                               + "; exact APK expected " + expected_script)
                        if not data.get("runnerLoaded"):
                            last_problem = "Candidate DOM exists but runnerStore not hydrated"
                            continue
                        if data.get("serviceWorkerCount") != 0:
                            raise RuntimeError("NATIVE_SERVICE_WORKER_STILL_REGISTERED: "
                                               + str(data["serviceWorkerCount"]))
                        if not str(data.get("origin", "")).startswith("https://localhost"):
                            raise RuntimeError("Unexpected native local origin: " + repr(data.get("origin")))
                        print("NATIVE_ANDROID_FRONTEND_MARKER_PASS=" + EXPECTED_MARKER)
                        print("NATIVE_ANDROID_SCRIPT_MATCH_PASS=" + expected_script)
                        print("NATIVE_ANDROID_RUNNER_BOOTSTRAP_PASS")
                        print("NATIVE_ANDROID_SHELL_SERVICE_WORKERS=0")
                        print("NATIVE_FRONTEND_IDENTITY_QUALIFIED=true")
                        print("NATIVE_TOUCH_GAMEPLAY_QUALIFIED=false")
                        return
                    finally:
                        ws.close()
            except RuntimeError:
                raise
            except Exception as exc:
                last_problem = f"{type(exc).__name__}: {exc}"
            time.sleep(3)
        raise RuntimeError("BLOCKED: WebView DOM never became identity-qualified: " + last_problem)
    finally:
        try:
            adb("forward", "--remove", "tcp:9333")
        except Exception as exc:
            print("WARN: failed to remove temporary ADB forward: " + repr(exc), file=sys.stderr)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print("NATIVE_ANDROID_FRONTEND_IDENTITY_FAIL: "
              + type(exc).__name__ + ": " + str(exc), file=sys.stderr)
        raise SystemExit(1)
