# OLFi savings shortcut: build 49 preparation

Date: 29 November 2026

## Candidate and isolation

- Worktree: `/Users/mahmoudalaaeldin/Documents/Projects/VibeCoding/Projects/BuyOut/.worktrees/olfi-demo-polish`.
- Branch: `codex/olfi-demo-polish`; starting committed source `1366eb0`.
- Version stays `1.0.0`; build number is `49` in Expo config, the package release check, the check script default, native Info.plist and both Xcode configurations.
- Bundle ID remains `com.mahmoudahmedalaa.buyout`; signing team remains `2S42RLH67Y`.
- Scope being integrated: an explicit savings-report shortcut using the existing offer comparison/report and a bounded mobile primary-button readability pass. Financing formulas, account data and existing routes are not release-metadata work.
- The controller records and pushes the final reviewed source commit before archiving. This document records preparation, not archive, upload or TestFlight availability.
- No dependency, Podfile.lock, signing credential, server or database changes were made in this preparation. Generated native Info.plist/project remain ignored by the existing Expo repository policy.

## Metadata verification

`node app/scripts/check-ios-build-number.js 49` passed: Expo/native/build counters are 49 and all marketing versions are 1.0.0. Plists should be validated again after any native regeneration.

| File under app | SHA-256 at preparation |
| --- | --- |
| `package-lock.json` | `ad577426a787c55428ac4bdf6ca57216b85804f6eaa33d32a76935c0656ae33e` |
| `ios/Podfile.lock` | `0fc7369b889a35e4d8b16cd117c1675d2ea693476bdf20616cbb0dbc60e3079f` |
| `ios/OLFi/Info.plist` | `d9e7f39f1ee719c5e4b6fbcb64537b243198f2e3fbfc7cea4e8961a4849dca45` |
| `ios/OLFi.xcodeproj/project.pbxproj` | `62fb6c11212a9d2c831b34a25273836f83fa864f410f0bb74162b19efc83521a` |

## Disk preflight and preservation

- Measured starting free space: about **3.2 GiB** on the Data volume. That is constrained headroom for a cold native archive; preparation does not establish that the archive can finish at this level.
- Build 48 DerivedData has already been removed by the controller. Keep the build-47 and build-48 archives, native Pods, dependencies, canonical dirty checkout and active Metro session intact.
- Read-only inspection identified the following possible regenerable cache candidates. No deletions were performed by this preparation agent:
  - `/Users/mahmoudalaaeldin/Library/Developer/Xcode/DerivedData/OLFi-cnzewkzxqptkxweysmmnzfmucyof`: 780 MiB allocated. Before cleanup, the controller must confirm that no active build is using it.
  - `/Users/mahmoudalaaeldin/Library/Developer/Xcode/DerivedData/ModuleCache.noindex`: 1.1 GiB allocated. Shared compiler cache, not exclusively this task's output; consider separately from the task-specific cache.
  - `/private/tmp/olfi-mockup-swift-cache`: 60 MiB allocated, generated for static mockup rasterization.
- Export directories are absent; task `ios/build` is only 848 KiB. Small logs and screenshot evidence are not a meaningful space recovery target.
- Controller follow-up: verified the named OLFi DerivedData belongs to this worktree and no native build/compiler was active, then removed only that inactive DerivedData and the regenerable shared ModuleCache. The build-48 archive was preserved. Actual free space afterward was **3.8 GiB**, not the sum of reported allocation sizes. This preparation agent performed no deletions.
- Allocated sizes are not guaranteed APFS space recovery. The controller will monitor headroom during the single two-job archive; 3.8 GiB is an observed starting condition, not proof that a cold archive will finish.

## Planned local archive, controller only

Use a new build-49 path. Do not overwrite or remove earlier archives. Keep parallelism at two jobs unless the controller observes a reason to reduce it.

```zsh
OLFI_SOURCE='/Users/mahmoudalaaeldin/Documents/Projects/VibeCoding/Projects/BuyOut/.worktrees/olfi-demo-polish'
OLFI_ARCHIVE_PATH='/Users/mahmoudalaaeldin/Library/Developer/Xcode/Archives/2026-11-29/OLFi Savings Shortcut 1.0.0 (49).xcarchive'
OLFI_DERIVED_DATA='/Users/mahmoudalaaeldin/Documents/Projects/VibeCoding/Projects/BuyOut/.artifacts/olfi-savings-shortcut-derived49'
xcodebuild \
  -workspace "$OLFI_SOURCE/app/ios/OLFi.xcworkspace" \
  -scheme OLFi \
  -configuration Release \
  -destination 'generic/platform=iOS' \
  -archivePath "$OLFI_ARCHIVE_PATH" \
  -derivedDataPath "$OLFI_DERIVED_DATA" \
  -jobs 2 \
  -allowProvisioningUpdates \
  archive > /tmp/olfi-savings-shortcut-archive49.log 2>&1
```

Before this command, require the final reviewed source, passing focused regressions/typecheck/contrast checks and simulator proof of the savings destination and loading/empty states. Bundle the actual production configuration; demo access must use the visible normal-authentication action, not a forced session or fake data.

## Separate release proof

- Require exit 0 and `ARCHIVE SUCCEEDED`, actual metadata 1.0.0 (49), correct bundle/team, a nonempty embedded JS bundle and verified signing.
- Record final source and embedded-bundle hashes and verify bundling occurred after the final source freeze.
- Upload once through the existing authorized distribution path; preserve logs and warnings. Upload is not Apple processing or phone installation.
- Verify TestFlight processing/tester availability separately. Existing phone sessions must remain the user's choice; Profile → Sign out → Try demo opens Hassan through ordinary authentication when desired.
- This preparation ran no archive, upload, server restart, database mutation or cleanup deletion.
