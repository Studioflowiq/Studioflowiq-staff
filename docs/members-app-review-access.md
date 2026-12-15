# Members review-account access candidate

## Confirmed source problem

App Store Connect build 22 was built from Site commit `8f8d70260878a69c60b2caa078351bf22cb49e48` using `member-testflight`. Its Members sign-in screen hides the email/password card behind `!MEMBER` and offers only a private invitation link. That screen cannot use the email/password supplied in review metadata.

The current Site mobile tree is unchanged from that build's mobile tree: `12982d5ff104d66eddc870be671330ee5ce32221`. The isolated native baseline branch `review/studio-members-build22-source` imports that exact tree, with no application changes. Its commit is `6aada98406c66fa2f80cca4826ee3edde977145c`.

The candidate restores the working account-access path from the newer native SignIn implementation while preserving the build 22 source's MemberCare, phone announcement inbox, staff MFA field, icons, and other features. It does not replace the application wholesale with the older release branch. The only dependency change is the native scene plugin required by the observed iOS 27 launch crash described below.

## Resulting sign-in behavior

An activated member enters **Member email**, taps **Continue**, enters **Password**, then taps **Sign in**. The app calls `/api/member-login` with the member variant and uses the returned session to load `/api/member` before considering the member connected.

First-time setup remains available through **First visit? Set up with your invitation**. The app validates the invitation origin/path, inspects the invitation, and requires matching passwords for setup. An invitation is not required for an already activated email login. Multiple studio memberships can be selected after credential verification. Staff login retains its authenticator/recovery-code field and staff endpoint.

The auth screen has its own keyboard-avoidance container, staged email/password fields, and persistent tap handling. Securely saved email cannot overwrite an address the user has already typed. Duplicate keyboard submissions are blocked while a request is pending. Sign-out revokes the member session through the member logout endpoint.

## Completed local checks

- TypeScript passed (`npm run typecheck`).
- All 20 tests passed (`npm test`), including eight added authentication tests. The untouched build 22 source passed its original 12 tests.
- Member JavaScript/Hermes bundle export passed for iOS (818 modules) and Android (826 modules), using `EXPO_PUBLIC_APP_VARIANT=member npm run bundle`.
- New Maestro YAML and simulator-selector Python syntax parsed.
- Fresh iOS prebuild passed with the required scene manifest and factory provider; the generated AppDelegate has no legacy direct window/startup block.
- Actual authenticated access using the review account remains unverified: the real-account stage was explicitly skipped. No review password or live session was read or stored in source.

## First simulator result: native launch crash

The simulator binary built successfully from `1552cc86b1bc17c42986d825492e7d43fa48282d` as EAS build `c2faa852-d9e8-4d23-99dc-17bd3c88f184`. The first test then failed before reaching the email field. Its screenshot shows the simulator home screen, and the crash report records `SIGTRAP` in `UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption`. The simulator log explicitly reports that the application failed to launch because the UIScene life cycle is required.

The produced app's Info.plist confirms `com.studioflowiq.members`, `DTSDKName=iphonesimulator27.1`, `DTXcode=2710`, and no `UIApplicationSceneManifest`. The simulator log confirms the iOS 27.1 runtime. This is a native startup incompatibility, not a bad field selector, and requires a rebuilt binary. It is separate from the confirmed build 22 sign-in UI problem; it does not establish how the reviewed build 22 behaved under its original build toolchain.

For the Member variant, `app.config.js` now enables `ios.enableSceneSupport` through `expo-build-properties` 57.0.24. Expo 57.0.27 already includes the needed runtime. The lockfile adds that plugin and its required `@expo/schema-utils` patch (57.0.2 → 57.0.3), with no other dependency changes. The Staff variant's configuration is unchanged.

Fresh prebuild emits a `UIApplicationSceneManifest` with `EXExpoAppSceneDelegate` and makes the AppDelegate implement `ExpoReactNativeFactoryProvider`; it removes the legacy `UIWindow(frame:)` / `factory.startReactNative(...)` startup. This uses Expo's supported SDK 57 migration path. The simulator selector now requires iOS 27 or newer so an older runtime cannot conceal the same launch incompatibility.

Evidence is preserved locally under `/workspace/scratch/84de88af479e/native-studio-members-review-20261215/.qa/`: `candidate-run1.tar.gz`, `run1/crash-report.txt`, `run1/device-simulator.log`, `run1/commands.json`, and `run1/step-004-assertCondition-field-member-email.png`. These artifacts are excluded from Git.

Expo Doctor 1.21.9 reports 20/21 checks passing after refreshing its version metadata. Its only failed check recommends available Expo/media/notification patches and TypeScript 6 rather than the existing 5.9.3. Schema, peer dependencies, native tooling, duplicate dependencies, and Hermes-regression checks pass. The existing TypeScript compiler and all application tests/export checks pass; unrelated dependencies have not been upgraded to silence recommendations.

Primary references: [Expo SDK 57 scene-support property](https://docs.expo.dev/versions/v57.0.0/sdk/build-properties/#pluginconfigtypeios), [Expo scene-life-cycle migration](https://github.com/expo/fyi/blob/main/ios-scene-lifecycle.md#staying-on-sdk-57-with-xcode-27), and [Expo issue 46664 with the supported SDK 57 configuration](https://github.com/expo/expo/issues/46664).

## Second simulator result: launch fixed; email replacement test corrected

Workflow `01a27a2b-755e-7c76-9986-621827593869` built source `3500d7a91973c39c28541eb7c83d497d50ca2393` into simulator binary `aca950de-4e38-4336-926b-2983fd9069cb`. The application launched and reached the native credential controls, confirming that this binary gets past the previous scene-life-cycle startup crash. Real account verification was skipped.

The controls flow failed when replacing the first dummy email. Its failure screenshot shows `second.probe@example.invalid.invalid` in the email field. [Maestro's `eraseText` command](https://docs.maestro.dev/reference/commands-available/erasetext) sends backspaces from the current caret; its default count of 50 is sufficient for this short address, but it does not select text after the caret. A caret before the final `.invalid` suffix explains the observed retained suffix.

The first test-only correction used Maestro's documented iOS whole-field clearing sequence: long-press the email input, choose **Select All**, then send one backspace. Workflow `01a27a4c-8717-787c-a1ab-43ceb1c6c5b5` reused the same binary but found no **Select All** element. Its failure screenshot shows the first dummy address and keyboard, with no edit menu. Source inspection confirms that this screen uses a plain React Native TextInput without `contextMenuHidden`, a selection override, or `selectTextOnFocus`; there is no evidence of an application defect from this menu step.

The current test verifies email replacement immediately after typing, when the caret is still at the end. It sends exactly 30 backspaces for the known 30-character dummy address, enters the replacement, and verifies the complete value against the field ID and an anchored, escaped text pattern. It then separately checks that **Change email** returns to the retained address and resets the password (the **Sign in** button is disabled until a new dummy password is entered). This verifies typing, correction, navigation, and reset behavior without relying on an iOS selection menu or guessing a caret position after re-focusing. No application source changed for either harness correction.

## Third controls result: test tapped a keyboard-covered button

Workflow `01a27a5a-1e2c-7a9d-bbae-e7b9470ccd96` reused `aca950de-4e38-4336-926b-2983fd9069cb` with source `7b197ac23e1d7d2a52d64ce5fb3c08702f45abe8`. Both exact dummy-email assertions passed, including the replacement. The next **Continue** tap returned, but the password field never appeared.

The failure artifact provides concrete geometry. With the keyboard open, the ScrollView viewport is `y=75–413`; **Continue** is below it at `[41,413][425,461]`. Maestro nevertheless targeted that clipped accessibility node and injected a tap at `(233,437)`. The keyboard's **t** key occupies `[188,425][234,481]`, so the tap entered `t` into the email. The failure hierarchy and screenshot show `second.probe@example.invalidt`. No password input command ran, and the crash check found no application crash. The form correctly reduced its scrollable viewport for the keyboard; the test attempted to tap content outside that viewport.

The next harness revision used a normal upward swipe within the visible form before both **Continue** taps and the lower invitation controls. The gesture stays between 50% and 25% of screen height, above the keyboard and below the fixed header on this reviewed simulator. It waits for the scroll to settle, rechecks the exact email, and keeps the password/reset and invalid-invitation assertions. Screenshots immediately before Continue and invitation submission preserve evidence that those controls are exposed. The future authenticated flow uses the same scrolling for its Continue and Sign in buttons, with all authenticated destination/session/sign-out assertions retained. This follows Maestro's documented [custom scrolling for partial-screen containers](https://docs.maestro.dev/examples/recipes/custom-scrolling-for-screen-fragments). No app code, native configuration, or dependency changed, so the same simulator binary remains appropriate. The subsequent results are recorded below; these findings do not certify real-account access.

The inspected artifact is under `.qa/controls-run-7b197ac/tests/2026-12-15_074130/`, including `maestro.log` and the flow's `commands.json`, failure hierarchy, and screenshot. These diagnostic files are excluded from Git.

## Fourth controls result: credential controls passed; invitation tap still covered

Workflow `01a27a67-94b1-77e7-876d-2cf18acb6cd1` reused the same binary with source `06c627c1a8e1ed00de013270a801c3cc33d64127`. Both Continue transitions, exact email retention, password typing, and the disabled/enabled Sign in checks passed. The first Continue tap now landed at `(233,293)` within its exposed `y=269–317` bounds. The flow later failed because invitation setup did not open.

The invitation attempt shows why the previous fixed center swipe was insufficient. It began at `(233,339)`, inside the focused password field's `[42,310][424,358]` bounds, and the form did not move. The invitation button remained at `[20,465][446,514]`; the subsequent tap at `(233,489)` landed in the keyboard's **g** key at `[211,481][257,537]`. The failure hierarchy contains 20 password-mask characters after a 19-character dummy password. No application crash occurred. The missing invitation field follows an intercepted tap, not evidence that the invitation handler failed.

The shared test helper now swipes in the left form gutter: x5% is x23 on this simulator, inside the ScrollView's x0–466 bounds and outside the input fields' x42–424 bounds. It retains the same vertical range within the visible form. Before a keyboard-open tap, the helper requires the following lower control to be above the keyboard's `inputView` node; this ensures the complete intended button is exposed. This uses the actual Maestro selector behavior—`above` compares top edges—rather than assuming it checks an element's bottom edge. Up to two additional gutter scrolls are allowed only while that position condition is unmet. No tap is retried and no existing assertion is relaxed. Invitation opening also has an immediate **Close invitation setup** assertion and a pre-tap screenshot.

The artifact is under `.qa/controls-run-06c627c/tests/2026-12-15_075505/`. The app, native configuration, dependencies, simulator binary, and compiled production build 23 are unchanged. This run verified the credential controls, but invitation verification was still pending at that point.

## Complete credential and invitation controls: passed

Expo workflow `01a27a74-0bfd-7079-9d32-c9375d522756` ran `.eas/workflows/retest-members-review.yml` from source `69ad84e83cb426b3407153aacdcc1ab7dd5cc56c`, reusing simulator build `aca950de-4e38-4336-926b-2983fd9069cb`. Expo reports **Succeeded**, with **1 test passed**. The job **Verify email, password and invitation controls** succeeded in 4 minutes 22 seconds; the workflow took 5 minutes 4 seconds.

The passing flow verifies exact email entry and correction, both Continue transitions, password typing, Change email retaining the address and clearing the password, the disabled/enabled Sign in state, opening the invitation panel, and rejection of an invalid invitation with the expected message. The required assertions were retained throughout the harness corrections. The final gutter helper also checks that the following lower control clears the keyboard before tapping the intended button.

`run_authenticated=false` intentionally skipped **Verify existing review login and studio access**. No real-account sign-in, authenticated studio content, session restoration, or sign-out success is claimed. The app code, native configuration, and dependencies are identical to the scene-fixed simulator and compiled production candidate. No app rebuild was required for these test-only corrections.

For a further controls-only check, reuse the same binary with `run_authenticated=false`. Enable the authenticated stage only after actual review credentials have been entered securely, as described below.

## Simulator verification

In Expo project `studioflowiq-team/studioflowiq-membersstudioflowiq-members`, run `.eas/workflows/verify-members-review.yml` from the candidate branch.

The workflow creates a new Members simulator binary from this source and tests email/password editing, changing email, and invalid-invitation handling. Its `run_authenticated` input defaults to `false`, so these controls can be checked independently and the real-account stage is explicitly **skipped**.

After actual review credentials have been entered securely into the Expo `preview` environment, set `run_authenticated=true`. The second stage uses `MAESTRO_REVIEW_EMAIL` and `MAESTRO_REVIEW_PASSWORD` to sign in, reach the home, classes, reservations, and account screens, restore the session after relaunch, and sign out. A preflight rejects missing or masked placeholders and invalid email syntax without printing values. Protected browser text such as `<redacted>` is not an account value, and it cannot establish the real password length. There is no confirmed legacy-password issue and no password-policy/server change in this candidate.

The selector requires iOS 27 or newer and logs the actual installed iPhone model and runtime. The tests do not reserve or cancel classes, make purchases, change account details, or delete accounts. This workflow contains no production build or App Store upload job.

For subsequent test-only corrections or review-variable setup, `.eas/workflows/retest-members-review.yml` accepts an existing simulator `build_id` and runs both test stages without another build. Do not use the first crashed binary above to verify the scene fix; that fix requires the new native build.

## Release handoff

Two separate manual workflows prepare a device-test candidate. Neither is triggered by pushes, pull requests, simulator results, or the other workflow:

1. `.eas/workflows/build-members-review-production.yml` builds the current candidate with `member-testflight`, the Member app variant, and remote auto-increment. The Member production profile uses the same Xcode 27.1 image as the simulator build.
2. `.eas/workflows/upload-members-review-production.yml` takes the selected store `build_id` and uploads it using `submit.member-testflight`: Apple app `6822994842`, bundle `com.studioflowiq.members`, team `UCLH3R22ZQ`.

Production candidate **build 23** compiled successfully as EAS build `93a0028d-153a-4da8-b00e-03d10ceacbcf`. Its application source matches the simulator that passed the complete controls flow; the later source changes are limited to test harness files and this report. A TestFlight candidate enables actual device/account testing. Uploading it does not mean real sign-in has passed and does not select a replacement build for App Review. Authenticated access remains unverified until actual credentials can be used securely.

Replace the inaccessible build in the submission only after the replacement passes verification. Keep the review-account credentials in App Store Connect and describe the exact path: Member email → Continue → Password → Sign in. Do not claim that the existing build 22 has been changed by a source or website update; the native UI requires a replacement binary.
