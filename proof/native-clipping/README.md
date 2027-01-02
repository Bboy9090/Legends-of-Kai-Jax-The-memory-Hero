# Private R30 diagnostic — not game source and not a release test

The R27 XCTest app capture appeared clipped to portrait-width content in landscape while accessibility reported a full landscape WebView. This tool helps discriminate the physical observation without changing the game or saves. Do not update, build, install, launch, terminate, reset, or modify anything on a device merely to use this tool. Use the already-authorized isolated Family Test only. No production data.

1. Recover the original R27 PNGs and match their prior SHA-256 receipts. Keep raw captures untouched. Use the actual XCT app landscape camera geometry, not a photo resized to fit a screen.
2. On the next authorized isolated physical capture, collect an app screenshot and independent full-screen screenshot of the same visible review screen, in the same landscape orientation, near-simultaneously. Record their acquisition API, wall time, app build and native WebView frame. Visual inspection must confirm the same scene; matching files do not establish independence.
3. If authorized Web Inspector is available for the existing review app, evaluate `web_geometry.js` read-only. Record the exact returned JSON in a new text file. If more than one visible candidate exists, inspect the actual screen element and record its measured width separately; do not invent or select a convenient substitute. If metrics are missing, remain inconclusive. Do not enable inspection or alter the wrapper just for this diagnostic without evaluating the review signing/build gate.
4. Run using existing Python and Pillow (no new install implied):

```sh
python3 geometry_probe.py --app-png /path/to/app.png --screen-png /path/to/screen.png --web-metrics /path/to/read-only-metrics.json --native-width 844 --native-height 390
```

The dimensions above are the R27 captured accessibility geometry; measure and supply actual geometry for any new capture. Omit screen or metrics if absent; then the output remains explicitly incomplete. The command only reads inputs and prints JSON. A large dark region can be intentional art or an orientation/capture artifact; do not assert root cause from pixels alone. A narrow physical web viewport suggests native viewport/orientation investigation, a full viewport plus narrow DOM shell suggests CSS/layout investigation, and disagreement across capture sources suggests screenshot/compositor investigation. Full width metrics alone do not certify visible control access. Correct the cause in the exact candidate only after the discriminator and positive/negative physical tests. No release pass or FPS assertion can be produced by this program.

Validation: eight targeted synthetic fixtures. The initial run identified an overly permissive zoom comparison; the implementation was corrected with original assertions unchanged, and the final run passed 8/8. Prior logs and browser sanity evidence remain in the private diagnostic evidence archive; no physical-device test is claimed here. `node --check web_geometry.js` exited 0; the expression has not been evaluated on the iPhone. The tool is an offline diagnostic, not a deployed game fix.
