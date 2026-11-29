# OLFi demo polish: native release preflight

Date: 29 November 2026

## Prepared state

- Branch: `codex/olfi-demo-polish`, based on preserved demo baseline `23eb62b`.
- Version `1.0.0`, tentative build `46`. Latest App Store Connect build has not yet been verified; build 46 must be checked for availability before upload.
- Bundle ID `com.mahmoudahmedalaa.buyout`, team `2S42RLH67Y`, Expo slug and schemes unchanged.
- Canonical app and earlier redesign worktree preserved. No archive or upload performed by this preparation task.
- The native `app/ios` tree is intentionally Git-ignored by the existing Expo configuration. It is an independent APFS clone of the canonical native tree, not a symlink. Build output and Xcode user state were excluded from the initial clone.
- npm lockfiles were byte-identical before dependency reuse. CocoaPods `pod install --deployment` completed with 112 pods, freezing the existing Podfile/lockfile.
- CocoaPods regenerated its script paths for this worktree. The cloned Expo configure script initially pointed at the canonical checkout; regeneration removed those stale source-root paths. Target build scripts derive the JS project root from this worktree's project directory.
- Native `MARKETING_VERSION` was aligned from `1.0` to the already-existing Expo/Info.plist `1.0.0`; build metadata was moved from 45 to 46 in Expo, Info.plist and both Xcode configurations.
- The tracked release checker now validates both build number and marketing-version consistency. `node app/scripts/check-ios-build-number.js` and `plutil -lint` passed.

## Provenance: SHA-256

| File under app | SHA-256 | Identical to canonical source |
| --- | --- | --- |
| `package-lock.json` | `ad577426a787c55428ac4bdf6ca57216b85804f6eaa33d32a76935c0656ae33e` | Yes |
| `ios/Podfile` | `2e5aa7ff51a2c737650f162b75816767e4a532b98a5801201344499ceffad84d` | Yes |
| `ios/Podfile.lock` | `0fc7369b889a35e4d8b16cd117c1675d2ea693476bdf20616cbb0dbc60e3079f` | Yes |
| `ios/OLFi/Info.plist` | `cb59dbf1ac993f3fcc05665a3bf7bfb23ae48df684799117a6f4ec50d006df72` | No, release metadata updated |
| `ios/OLFi.xcodeproj/project.pbxproj` | `067ff693ff93600311243a812593d5868662d4776c6f8fe72ef80d3964e58584` | No, release metadata updated |
| `ios/Podfile.properties.json` | `5fbe7596d89466459399b5366b9207eef12c76fdb27ec06dedbdf43d2c845bcd` | Yes |
| `ios/.xcode.env` | `3c02dca07775b31ce4e77dfb3bb660d7c6e577474d65a6216f1ea9bef54e1ca6` | Yes |
| `ios/.xcode.env.local` | `d199ad82ad2c1d6d9453873cab1e4676997cadbfc3948720b4bdc2486d354675` | Yes |

## Signing and delivery limits

- Installed Xcode: 26.2 (17C52).
- Keychain preflight found one Apple Development identity. It did not find a local Apple Distribution identity.
- Existing OLFi development provisioning profile expires 14 February 2027; existing Store provisioning profile expires 8 February 2027.
- Xcode managed distribution may supply signing at export/upload, but it has not been verified. No credentials or signing identities were changed.
- No App Store Connect API key was found in the standard local directories. The inspected browser session did not establish current OLFi TestFlight state.
- At preflight, disk headroom was 8.2 GiB. Use a single conservative native build, and keep archive/derived-data paths explicit.
- Local archive success, Apple upload, processing and tester availability must each be verified independently. This record establishes preparation only.
