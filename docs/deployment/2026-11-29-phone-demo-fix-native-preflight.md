# OLFi phone demo fix: build 48 preparation

Date: 29 November 2026

- Branch: `codex/olfi-demo-polish`; prior delivered source `a617554a30e86e9cd1240471722fc93172622b25` (build 47).
- Candidate: version `1.0.0`, build `48`; unchanged bundle `com.mahmoudahmedalaa.buyout`, team `2S42RLH67Y`, schemes and Expo project.
- Final build-48 source commit will be recorded by the controller after integrating the bounded fixes. This preparation is not an archive/upload result.
- Scope: make the existing Hassan demo reachable through ordinary sign-in, correct status/empty-state contrast and preserve the existing account/session choice. The controller traced the phone's different numbers to another retained account, not a database loss. No database mutation or forced demo session is part of this release.
- Existing physical native tree and Pods are reused unchanged apart from release counters. No pod install, dependency/lockfile change, server switch, archive or upload was performed by this preparation task.
- Expo, package release check, native Info.plist and both Xcode build counters are 48. Marketing version stays `1.0.0`.
- The build-47 archive is retained as fallback. Its generated DerivedData was already removed; build 48 will use a new cold cache at `BuyOut/.artifacts/olfi-phone-demo-fix-derived` with `-jobs 2`.
- Controller-reported starting headroom: about 5.4 GiB disk free and 3.1 GiB swap in use. Keep one native build at a time; do not delete the preserved release archive.
- Metadata check and plist validation passed. Source/runtime review and archive/upload/TestFlight processing remain the controller's separate proof steps.

## Prepared file hashes: SHA-256

| File under app | SHA-256 |
| --- | --- |
| `package-lock.json` | `ad577426a787c55428ac4bdf6ca57216b85804f6eaa33d32a76935c0656ae33e` |
| `ios/Podfile.lock` | `0fc7369b889a35e4d8b16cd117c1675d2ea693476bdf20616cbb0dbc60e3079f` |
| `ios/OLFi/Info.plist` | `c0548f98eda1e588b0945ce97fadff5e06adb893b752bc94e2088ec73a93ae5a` |
| `ios/OLFi.xcodeproj/project.pbxproj` | `c1c928dbf7d2691141be244e38a7b05ff0e5db15ea302123560310a760b3d289` |
