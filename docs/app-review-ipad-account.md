# AV8 iPad account review candidate

This candidate targets the December 1, 2026 App Review report that the login and registration page did not respond on an iPad Air 11-inch (M3), iPadOS 27.2.1. It is based on `av8fly-ios` commit `912e51145572a3f6aa9414f842e4e0e24623bf43`. The existing December 2 review branch adds a test workflow without changing the application code.

## Reviewed build provenance

Expo identifies the actual reviewed build 31 as `c5a6685842f9fdce5cf9bdd51f670fca77b58535`, titled “Share the iOS sign-in cookie store with native billing,” EAS build `1ec77a27-24a7-4b87-8fc0-a085a01a9bdd`. That commit is unavailable in the connected GitHub repository and AV8 Site history. The actual downloaded IPA nevertheless permits a direct comparison of its packaged JavaScript with accessible source.

The IPA identifies `com.av8fly.app`, version `1.0.0`, build `31`, built with Xcode 27.1. Rebuilding accessible source commit `9389cec9bce037324cf9657a9ce5b6ff17bcb942` produces the same Hermes source hash, `f45f821275e563f92e11d596d74a7921c7a261f2`. The complete 629,172-line disassemblies differ in exactly one line: the build-time debug filename. All instructions, constants, regular expressions, and other tables match. After normalizing that filename alone, both disassemblies have SHA-256 `9fe270c192716f16490de75533b5a31b9eda71237269eb48a32377e4bdaec1f8`.

This establishes packaged-JavaScript equivalence to the accessible cookie-fix source. Build 31 already includes the shared cookie store; cookie isolation is not established as the cause of its rejection. Its guide still uses a native Modal. The full missing Git/native source tree cannot be reconstructed from the IPA, and the raw bytecode files are not byte-for-byte identical because of their debug paths.

Compared with `9389cec`, this candidate preserves the dependency manifests/lockfile, app/EAS configuration, native modules/plugins, assets, `lib/`, and `AppleMembership.tsx` unchanged. It retains the later menu-search and departure-date improvements from the base branch. The new review-related application changes are modal sequencing, guide removal, and WebView recovery.

### Audit evidence

The following artifacts remain local and are excluded from Git. Their root is `/workspace/scratch/84de88af479e/native-av8-review-20261215/`:

| Artifact | Local path | Verification |
| --- | --- | --- |
| Actual build 31 IPA | `.qa/build31.ipa` | Bundle ID, version, and build confirmed in Info.plist |
| Actual build 31 Hermes bytecode | `.qa/build31-main.hbc` | 2,290,658 bytes; SHA-256 `26057702678331264c61fed42f7857fbde1e15a7f93cb27c2ff815f090094462` |
| Actual build disassembly | `.qa/build31-bytecode.txt` | 629,172 lines |
| Rebuilt `9389cec` disassembly | `.qa/cookie-baseline-bytecode.txt` | Equal after normalizing only the debug filename |
| First simulator failure | `.qa/run1/commands.json`, `.qa/run1/maestro.log`, `.qa/run1/step-069-assertCondition-Welcome_back.png` | Documents successful controls and the incorrect restart expectation |

The source rebuild is in sibling worktree `native-av8-build31-comparison`. Its exported bytecode is `dist/_expo/static/js/ios/index-35d8688ccf7d9c95a06f7ee91a0e75bf.hbc`, 2,290,574 bytes, SHA-256 `d7da7e08c6afd6fc39191d2986f586c577917dce8dd6cfbfd6c354143493922b`. Disassembly used the installed SDK's `hermesc -dump-bytecode`. The only normalized value is the line following `Debug filename table:`.

## Source findings and changes

- Opening Account & sign in from the feature drawer previously changed screens while the native drawer was dismissing. The per-screen effect could present another native Modal for the feature guide during that transition. The guide now stays inside the app view tree and is removed completely when closed. On iOS, drawer navigation waits for `onDismiss`, which also prevents overlapping the billing Modal. This addresses a plausible native touch-blocking cause; the exact review failure still requires device verification.
- The inherited November cookie correction is retained: in the installed react-native-webview implementation, `sharedCookiesEnabled` combined with `cacheEnabled=false` selects a nonpersistent WKWebsiteDataStore. Both WebViews now share the persistent store; API fetches still use `no-store`. The actual build 31 already contains this correction.
- Existing November 18 billing fixes are included: retain HTTP status, offer sign-in after 401, refresh membership when the session bridge reconnects, and discard stale membership responses. Sign-in from billing returns to billing.
- A terminated account WebView reloads. A terminated API WebView rejects pending requests promptly and reloads, instead of leaving an inert view or waiting for each request timeout.

## Local verification

- TypeScript: passed (`npm run typecheck`).
- Tests: 41 passed, 0 failed (`npm test`). The base branch had 28 of 29 tests passing; its external-checkout test relied on an outdated React hook index. That test now exercises the actual navigation and dismiss controls.
- iOS JavaScript/Hermes bundle: passed (`npm run bundle`, 774 modules).
- Expo Doctor 1.21.9: 20/21 checks passed. Its only failure is four available patch updates: `expo` 57.0.32 → 57.0.34, `expo-build-properties` 57.0.23 → 57.0.24, `expo-constants` 57.0.23 → 57.0.25, and `expo-sharing` 57.0.25 → 57.0.27. No missing peers, duplicate dependencies, native tooling, schema, or Hermes-regression checks failed. Dependencies remain pinned to the reviewed source; these warnings alone do not establish a cause for the touch report.
- Native iPad simulator compilation passed. Real account access, signed-device verification, and App Review acceptance remain pending; JavaScript tests and an exported bundle do not prove UIKit touch behavior.

### First simulator result and targeted retest

Simulator build `11c7ebf5-446d-4d5c-be2e-1851fe1f2a31` compiled successfully from application commit `fc641992cf0a85ff4594cc5b4a6cda8318e92f4b`. The first interaction run completed all three drawer/guide cycles, email typing, password visibility, registration-name typing, reset navigation, and return to sign-in. Its failure screenshot shows the normal Go / No-Go start screen after Home followed by `launchApp`.

The failed step was a test error: Maestro stops the app by default even with `clearState: false`. The log confirms a process stop before the failed expectation of the account page. The foreground check now sets `stopApp: false`, as documented by Maestro. This correction does not change application code.

Use `.eas/workflows/retest-ipad-account.yml` with the existing simulator build ID above. It verifies the corrected foreground path and can then run the real review-account sign-in stage. It reuses the binary and does not repeat the already completed three-cycle interaction sequence. The complete fresh-build workflow also contains the corrected foreground setting.

### Retest: controls passed; account verification blocked by placeholders

Run `01a27a17-c28c-7c07-975e-e17b24ea488d` passed the corrected foreground interaction on the same binary. Its sign-in stage then failed before submitting authentication: the screenshot shows literal `<redacted>` in the email input and the browser's “Enter an email address” validation. Both evaluated Maestro inputs contain a redaction placeholder. This is invalid test configuration, not evidence of an incorrect real password or an application authentication failure. The relevant screenshot and commands are under `.qa/run2/` as `step-020-assertCondition-Welcome_back.png` and `commands.json`.

Both simulator workflows now accept `run_authenticated`, default `false`. With the default, credential-independent controls run and the real account stage is explicitly **skipped**. After the actual credentials have been entered securely into Expo, set it to `true`. `scripts/require-review-credentials.py` rejects missing or masked values and invalid email syntax before Maestro starts, without displaying account values. Controls passing or an authenticated stage being skipped does not certify account access.

The Expo Doctor patch notes were inspected without upgrading. Expo 57.0.34 fixes an `expo/fetch` response-settlement issue after a network failure; this sign-in path uses browser fetch inside the WebView. The sharing patch concerns incoming shared files. Build-properties/constants patch entries report no user-facing changes. These notes do not establish a reason to change dependencies for the observed modal or placeholder-input findings.

## Run the candidate on iPad

Run `.eas/workflows/verify-ipad-account.yml` from this candidate branch in the AV8 Expo project (`studioflowiq-team/av8-flyav8fly`). It builds a new simulator binary from the candidate source, then runs:

1. `.maestro/ipad-account-interaction.yaml`: repeated drawer and guide dismissal; typing into sign-in and registration fields; password visibility; reset-screen navigation; and foreground interaction. This test does not create accounts or send reset messages.
2. When `run_authenticated=true`, `.maestro/ipad-account-signin.yaml`: real review-account sign-in, native flight workspace access, then authenticated membership access through the shared bridge. Otherwise this job is explicitly skipped.

The second job requires actual `MAESTRO_REVIEW_EMAIL` and `MAESTRO_REVIEW_PASSWORD` values in the Expo `preview` environment, entered through a secure credential workflow. Protected browser display text such as `<redacted>` is not a credential. Values are never stored in the repository. Missing or masked credentials block the authenticated job explicitly while preserving the separate interaction result.

The selection script prefers the iPad Air 11-inch (M3), uses an available runtime, and logs the actual hardware/runtime plus whether it exactly matches Apple's device. If the available runtime differs, record that difference and finish validation on the reported OS before declaring the review issue resolved.

This workflow has no production build or App Store submission job. Inspect its results and artifacts before building a replacement production binary. The production profile uses remote build numbering and `autoIncrement`; after validation it can produce a new build, and the existing `submit.production` profile targets Apple app `6824047557` / `com.av8fly.app`. Replacing the queued build and sending a review reply remain separate release actions.

## Manual production handoff

The release workflows have only `workflow_dispatch` triggers. Neither is connected to a push, pull request, simulator result, or to the other workflow.

1. After the simulator retest passes, run `.eas/workflows/build-review-production.yml` from the verified candidate branch. It uses the existing iOS `production` build profile, remote version source, and `autoIncrement: true`. Record its build ID and new build number, then inspect that binary before upload.
2. Run `.eas/workflows/upload-review-production.yml` with that exact production `build_id` after verification. It uses the existing `submit.production` profile: Apple app `6824047557`, bundle `com.av8fly.app`, team `UCLH3R22ZQ`. This uploads to App Store Connect; it does not select a build in the review submission, reply to Apple, or release the app.

These workflows are prepared for a manual release decision and have not been triggered as part of the source changes.

## Primary references

- [React Native Modal onDismiss](https://reactnative.dev/docs/modal#ondismiss): callback after native dismissal.
- [React Native issue 50152](https://github.com/react/react-native/issues/50152): reported touch-blocking behavior around overlapping modal transitions. This is supporting context, not proof of the reviewer's exact failure.
- [Expo Maestro jobs](https://docs.expo.dev/eas/workflows/pre-packaged-jobs/#maestro): simulator build input, device selection, environment variables, and test artifacts.
