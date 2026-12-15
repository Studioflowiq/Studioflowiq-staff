# AV8 iPad account review candidate

This candidate targets the December 1, 2026 App Review report that the login and registration page did not respond on an iPad Air 11-inch (M3), iPadOS 27.2.1. It is based on `av8fly-ios` commit `912e51145572a3f6aa9414f842e4e0e24623bf43`. The existing December 2 review branch adds a test workflow without changing the application code.

## Source findings and changes

- Opening Account & sign in from the feature drawer previously changed screens while the native drawer was dismissing. The per-screen effect could present another native Modal for the feature guide during that transition. The guide now stays inside the app view tree and is removed completely when closed. On iOS, drawer navigation waits for `onDismiss`, which also prevents overlapping the billing Modal. This addresses a plausible native touch-blocking cause; the exact review failure still requires device verification.
- In the installed react-native-webview implementation, `sharedCookiesEnabled` combined with `cacheEnabled=false` selects a nonpersistent WKWebsiteDataStore. The hidden API WebView used that combination while the sign-in WebView used a persistent store. Both now share the persistent store; API fetches still use `no-store`.
- Existing November 18 billing fixes are included: retain HTTP status, offer sign-in after 401, refresh membership when the session bridge reconnects, and discard stale membership responses. Sign-in from billing returns to billing.
- A terminated account WebView reloads. A terminated API WebView rejects pending requests promptly and reloads, instead of leaving an inert view or waiting for each request timeout.

## Local verification

- TypeScript: passed (`npm run typecheck`).
- Tests: 41 passed, 0 failed (`npm test`). The base branch had 28 of 29 tests passing; its external-checkout test relied on an outdated React hook index. That test now exercises the actual navigation and dismiss controls.
- iOS JavaScript/Hermes bundle: passed (`npm run bundle`, 774 modules).
- Native iPad simulator, signed device build, and App Review acceptance: pending. JavaScript tests and an exported bundle do not prove UIKit touch behavior.

## Run the candidate on iPad

Run `.eas/workflows/verify-ipad-account.yml` from this candidate branch in the AV8 Expo project (`studioflowiq-team/av8-flyav8fly`). It builds a new simulator binary from the candidate source, then runs:

1. `.maestro/ipad-account-interaction.yaml`: repeated drawer and guide dismissal; typing into sign-in and registration fields; password visibility; reset-screen navigation; and foreground interaction. This test does not create accounts or send reset messages.
2. `.maestro/ipad-account-signin.yaml`: real review-account sign-in, native flight workspace access, then authenticated membership access through the shared bridge.

The second job requires the existing `MAESTRO_REVIEW_EMAIL` and `MAESTRO_REVIEW_PASSWORD` variables in the Expo `preview` environment. Their values are never stored in the repository. Missing credentials fail the authenticated job explicitly while preserving the separate interaction result.

The selection script prefers the iPad Air 11-inch (M3), uses an available runtime, and logs the actual hardware/runtime plus whether it exactly matches Apple's device. If the available runtime differs, record that difference and finish validation on the reported OS before declaring the review issue resolved.

This workflow has no production build or App Store submission job. Inspect its results and artifacts before building a replacement production binary. The production profile uses remote build numbering and `autoIncrement`; after validation it can produce a new build, and the existing `submit.production` profile targets Apple app `6824047557` / `com.av8fly.app`. Replacing the queued build and sending a review reply remain separate release actions.

## Primary references

- [React Native Modal onDismiss](https://reactnative.dev/docs/modal#ondismiss): callback after native dismissal.
- [React Native issue 50152](https://github.com/react/react-native/issues/50152): reported touch-blocking behavior around overlapping modal transitions. This is supporting context, not proof of the reviewer's exact failure.
- [Expo Maestro jobs](https://docs.expo.dev/eas/workflows/pre-packaged-jobs/#maestro): simulator build input, device selection, environment variables, and test artifacts.
