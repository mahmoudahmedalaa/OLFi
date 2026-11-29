# OLFi demo polish: native release preflight

Date: 29 November 2026

## Prepared state

- Branch: `codex/olfi-demo-polish`, based on preserved demo baseline `23eb62b`.
- Final local candidate: version `1.0.0`, build `47`. The controller verified Apple email evidence that build 46 had already processed and was available for testing on 18 May 2026 for App Store Connect app ID `6759198028` (BuyOut/OLFi). The first build-46 archive attempt was cancelled; build 47 avoids that known collision. This does not claim the current live App Store Connect maximum build has been verified.
- Bundle ID `com.mahmoudahmedalaa.buyout`, team `2S42RLH67Y`, Expo slug and schemes unchanged.
- Canonical app and earlier redesign worktree preserved. No archive or upload performed by this preparation task.
- The native `app/ios` tree is intentionally Git-ignored by the existing Expo configuration. It is an independent APFS clone of the canonical native tree, not a symlink. Build output and Xcode user state were excluded from the initial clone.
- npm lockfiles were byte-identical before dependency reuse. CocoaPods `pod install --deployment` completed with 112 pods, freezing the existing Podfile/lockfile.
- CocoaPods regenerated its script paths for this worktree. The cloned Expo configure script initially pointed at the canonical checkout; regeneration removed those stale source-root paths. Target build scripts derive the JS project root from this worktree's project directory.
- Native `MARKETING_VERSION` was aligned from `1.0` to the already-existing Expo/Info.plist `1.0.0`; build metadata was moved from 45 to 47 in Expo, Info.plist and both Xcode configurations.
- The tracked release checker now validates both build number and marketing-version consistency. `node app/scripts/check-ios-build-number.js` and `plutil -lint` passed.

## Provenance: SHA-256

| File under app | SHA-256 | Identical to canonical source |
| --- | --- | --- |
| `package-lock.json` | `ad577426a787c55428ac4bdf6ca57216b85804f6eaa33d32a76935c0656ae33e` | Yes |
| `ios/Podfile` | `2e5aa7ff51a2c737650f162b75816767e4a532b98a5801201344499ceffad84d` | Yes |
| `ios/Podfile.lock` | `0fc7369b889a35e4d8b16cd117c1675d2ea693476bdf20616cbb0dbc60e3079f` | Yes |
| `ios/OLFi/Info.plist` | `67b39e3ffa9e0808cad3639eca04d5aa822f0c6d357b9ad74891e60b207b1e72` | No, release metadata updated |
| `ios/OLFi.xcodeproj/project.pbxproj` | `be4e0355fb15c7547ef812b907824220318880cd686e2709efaf57bc0bf97350` | No, release metadata updated |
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
