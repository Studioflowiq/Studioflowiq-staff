# VayHaven Management and Guest review candidate — December 15, 2026

## Source provenance

The baseline is the exact committed `mobile/` tree from VayHaven Site commit `649ac750cd30f04a77e59fd4481f0c67ca487d4d`, whose tree ID is `39140e73f397a97ef34ede47c700348141c49371`. Its package version is 1.0.3. The earlier native GitHub release `release/vay-verified-20261105` at `1f876e2173298a3836e73362c267fd21725df725` is version 1.0.1. Importing the current Site source into a separate baseline keeps this candidate's review diff focused on the new fixes and verification tooling.

Expo identifies Management build 10 (`9c7e6a6f-d741-419d-860b-8bd32efb62ae`, profile `management-testflight`, SDK 57) with Site commit `e04f9222cb1935d5a0cc0773a94f8bd60f07a0ee`. That commit's `mobile/` tree is also `39140e73f397a97ef34ede47c700348141c49371`: a direct Git diff against the current Site baseline is empty. Thus the imported baseline matches the reviewed Management build's native source. Guest build 6 (`3f77ac4c-a993-4104-99a6-6cbb8dcb4d65`, `guest-testflight`, SDK 57) identifies Site commit `cdd631dca228a45c3255f73a0d42a853751618cd`, version 1.0.1, fingerprint `2c8a560342715649e457999091ab9b24c7f22058`. Its native tree is `ac4ef5156d78744a198834be6bdd7a983cf9c19d`. The current baseline differs in seven files: later portal loading/recovery and notification work, Square payment subframe allowance, expo-constants/version reporting, removal of the former local-notification-only plugin, and the shared version bump. These existing later changes are retained in this candidate. Guest’s marketing version is explicitly restored to 1.0.1 so its replacement fits the pending App Store version; its remote build number still increments. Management remains version 1.0.3.

## Candidate behavior and dependencies

Support → My account → Open account settings opens the authenticated personal account page in the matching Management or Guest portal. The native WebView rejects direct navigation to the software billing endpoint. Physical reservation/payment-provider navigation remains supported.

The corresponding web release is `2026-12-15-account-deletion-native-review`. It adds Management's My account entry; enables personal account deletion for guest, owner, company-management and property-care roles; hides company registration and software subscription checkout in native context; and rejects those native API operations. Personal invitation activation remains available.

Personal deletion retains current-password verification, optional MFA, and typed DELETE confirmation. It erases the personal login/profile, sessions, notification registrations, personal messages and personal uploads. Company reservations, financial obligations and staff-uploaded shared property/work documents remain under the published retention policy. Another person's account is never a deletion target.

A last company administrator can appoint a successor or explicitly confirm deletion of only their personal account while retaining company records and agreements. The latter requires an active platform administrator with existing cross-company access, checked atomically. Changes in role, password, MFA, work data, other administrators or platform custody can abort a stale deletion request. Platform-wide administrator roles are outside this customer-account deletion operation.

The corresponding web source `d740ab7989ec8fbe5af24283038ac36a1d7696af` was published as saved version 306; deployment `appgdep_6b214e158c488191bc2acd99b075b7dc` succeeded. The canonical Site later mirrored native revision `e10efaf812a717d5392fdb92cd08546bf13486aa` in commit `a4736761ee48142fdce61d918c1fbc14039d4e3a`, saved version 307, deployment `appgdep_6b21565850f48191b33149e41aa737bd` (succeeded). Web/server source remained identical to `d740ab7`. The next nullable-metadata guard correction is held from Site publication until its remote workflow is verified.

## Simulator checks without live deletion

The two manual workflows build only simulator candidates; neither submits an app nor creates a distribution release:

```sh
EXPO_PUBLIC_APP_VARIANT=management eas workflow:run .eas/workflows/verify-management-account.yml
EXPO_PUBLIC_APP_VARIANT=guest eas workflow:run .eas/workflows/verify-guest-account.yml
```

Use the matching existing Expo project. Set dedicated `MAESTRO_REVIEW_EMAIL` and `MAESTRO_REVIEW_PASSWORD` values in that project's preview environment. Do not commit them or use the platform owner's account. The Management account should be a normal company-management user; the Guest account must be an invited guest. The workflow aborts before login if credentials are absent or are masked placeholders, without printing values. At this handoff, the configured variables contain browser-redacted placeholders and authenticated checks remain blocked until real values are entered securely. The production build/upload workflows do not use these credentials. If MFA is enabled, this scripted sign-in needs a separate deliberate verification step and must not silently bypass MFA.

The flow signs in, navigates to deletion confirmation, records the controls, then chooses Keep my account. It never enters the current password or DELETE in the deletion form and never taps Permanently delete my account. The simulator selection script prefers the iPhone 17 Pro Max and logs the actual model/runtime used. Test output is simulator evidence only.

Local verification covers the native link tests and isolated web tests. An unrun workflow is not a passed simulator check.

## iOS 27 launch compatibility

The reviewed native baseline did not opt in to UIKit scene support. Expo SDK 57 apps built with Xcode 27 require that opt-in; a related app’s actual simulator run failed before React startup without it. This candidate keeps Expo 57.0.27, adds `expo-build-properties` 57.0.24, and sets `ios.enableSceneSupport: true`. Local prebuild generation verifies `UIApplicationSceneManifest` with `EXExpoAppSceneDelegate` and an AppDelegate conforming to `ExpoReactNativeFactoryProvider` without starting a separate window-based React root. A generated project is evidence of configuration, not a passed simulator launch.

- [Expo’s SDK 57/Xcode 27 guidance](https://github.com/expo/expo/issues/46664)
- [Expo BuildProperties scene-support option](https://docs.expo.dev/versions/v57.0.0/sdk/build-properties/#pluginconfigtypeios)

## Prepared production build and upload workflows

Only these manual workflows build and upload replacement store binaries:

```sh
EXPO_PUBLIC_APP_VARIANT=management eas workflow:run .eas/workflows/release-management-review.yml
EXPO_PUBLIC_APP_VARIANT=guest eas workflow:run .eas/workflows/release-guest-review.yml
```

They have not been triggered during preparation. There are no push, schedule, or pull-request triggers. Use the matching existing Expo project and the verified native candidate commit. Each workflow builds with its existing `management-testflight` or `guest-testflight` profile, keeps `appVersionSource: remote` and `autoIncrement: true`, and uses the same Xcode 27.1 image as simulator verification. It submits only the build ID returned by its own build job using the matching existing submit profile and App Store ID.

Before submission, all four release/upload workflows retrieve the binary with `get-build` filters for the exact bundle, marketing version, profile, iOS/store distribution, build number and `simulator: false`. The guard checks the returned identity and requires its build ID and number to match the original build job or explicit manual inputs. It also requires a build number newer than Apple’s reviewed build. A concurrent or different build cannot be substituted. The workflows do not guess or reset Expo’s remote counter and contain no Vendor release job, TestFlight group invitation, public App Review submission, or public-release operation. Uploading a binary to App Store Connect is separate from selecting it for App Review.

Build metadata is transported as one `toJSON(needs.find_build.outputs)` environment string, then parsed by the guard. The official [workflow syntax](https://docs.expo.dev/eas/workflows/syntax/#get-build) specifies the simulator output as `"true" | "false" | null`; Expo’s underlying build metadata also makes the field optional. The guard therefore permits a null or omitted flag while relying on the server’s non-simulator lookup filter and mandatory exact identity/build binding. It does not reinterpret null as false. Explicit true or malformed flags still stop upload, as do missing or mismatched store/platform/profile/bundle/version/ID/number fields. This corrects the earlier overstrict guard, which rejected a valid App Store build after retrieval.

| App | Marketing version | Existing build/submit profile | Bundle | App Store ID |
| --- | --- | --- | --- | --- |
| Management | 1.0.3 | management-testflight | com.vayhaven.management | 6823149422 |
| Guest | 1.0.1 | guest-testflight | com.vayhaven.guest | 6823152178 |

### Upload an existing successful binary without rebuilding

The initial Management run produced successful build `4d4d1198-1335-4c75-b124-813324eeb06f`, version 1.0.3 (11). Its first upload job stopped during parameter validation at `env.VAY_REVIEW_SIMULATOR`. The initial recovery run `01a27a36-3701-797b-9a28-b1a74993a9c0` retrieved the exact App Store binary but stopped at the guard’s unsupported requirement for a reported false simulator flag. No upload completed in either attempt. Reuse the same binary with this corrected manual workflow:

```sh
EXPO_PUBLIC_APP_VARIANT=management eas workflow:run .eas/workflows/upload-existing-management-review.yml -F build_id=4d4d1198-1335-4c75-b124-813324eeb06f -F build_number=11
```

The corresponding Guest workflow is `.eas/workflows/upload-existing-guest-review.yml`. Supply `build_id` and `build_number` from a successful Guest binary. Both inputs are required strings. Each workflow uses the documented `get-build` filters for the exact bundle, marketing version, profile, store distribution, non-simulator flag and supplied build number. The before-submit guard additionally requires the returned build ID and number to match the explicit inputs. It never selects a different “latest” build, and these workflows contain no build job.

Start the new upload-existing workflow from the corrected source revision; retrying an old failed job retains its old workflow definition. These workflow/guard changes do not require recompiling Management 11.

Guest build `991e2fe1-175b-4880-894d-a42970079d4f` failed native signing because its provisioning profile lacked Push Notifications and `aps-environment`. It is not an uploadable binary. The newer Guest source registers real push tokens and handles notification taps; the former local-notification-only plugin would remove the entitlement and break those newer paths. The exact Guest identifier’s Push Notifications capability has since been enabled, and its matching existing App Store profile was refreshed in Expo with production `aps-environment`, the same bundle, and the same distribution certificate. A new successful Guest build is still required. This workflow correction changes no Guest app code or entitlements.

Use [the separate physical-device recording instructions](physical-device-deletion-recordings.md) after installing the intended replacement build. Simulator confirmation-screen footage does not show completed deletion.

## Physical-device evidence still required by Apple

Use dedicated disposable accounts in an isolated test company. On a real iPhone, record opening the app, signing in, navigating to My account, reading the deletion/retention explanation, completing password/MFA and typed DELETE (plus the last-administrator acknowledgement when applicable), submitting, and the final Account deleted screen. Demonstrate sign-in no longer works with the deleted account. Do not delete a live customer, company owner, or the shared App Review login to create the recording. Keep the separate review login valid for Apple's subsequent review.

The existing demo property-management login is the only company administrator in its demo company. Its deletion screen therefore includes the account-only retention acknowledgement. The Guest review login is a guest account. These facts were checked read-only; no live account was deleted or altered for this change.

## Reference documentation

- [Expo workflow syntax and environment variables](https://docs.expo.dev/eas/workflows/syntax/)
- [Expo simulator/Maestro jobs and hooks](https://docs.expo.dev/eas/workflows/pre-packaged-jobs/)
