# Members review-account access candidate

## Confirmed source problem

App Store Connect build 22 was built from Site commit `8f8d70260878a69c60b2caa078351bf22cb49e48` using `member-testflight`. Its Members sign-in screen hides the email/password card behind `!MEMBER` and offers only a private invitation link. That screen cannot use the email/password supplied in review metadata.

The current Site mobile tree is unchanged from that build's mobile tree: `12982d5ff104d66eddc870be671330ee5ce32221`. The isolated native baseline branch `review/studio-members-build22-source` imports that exact tree, with no application changes. Its commit is `6aada98406c66fa2f80cca4826ee3edde977145c`.

The candidate restores the working account-access path from the newer native SignIn implementation while preserving the build 22 source's MemberCare, phone announcement inbox, staff MFA field, icons, package versions, and other features. It does not replace the application wholesale with the older release branch.

## Resulting sign-in behavior

An activated member enters **Member email**, taps **Continue**, enters **Password**, then taps **Sign in**. The app calls `/api/member-login` with the member variant and uses the returned session to load `/api/member` before considering the member connected.

First-time setup remains available through **First visit? Set up with your invitation**. The app validates the invitation origin/path, inspects the invitation, and requires matching passwords for setup. An invitation is not required for an already activated email login. Multiple studio memberships can be selected after credential verification. Staff login retains its authenticator/recovery-code field and staff endpoint.

The auth screen has its own keyboard-avoidance container, staged email/password fields, and persistent tap handling. Securely saved email cannot overwrite an address the user has already typed. Duplicate keyboard submissions are blocked while a request is pending. Sign-out revokes the member session through the member logout endpoint.

## Completed local checks

- TypeScript passed (`npm run typecheck`).
- All 20 tests passed (`npm test`), including eight added authentication tests. The untouched build 22 source passed its original 12 tests.
- Member JavaScript/Hermes bundle export passed for iOS (818 modules) and Android (826 modules), using `EXPO_PUBLIC_APP_VARIANT=member npm run bundle`.
- New Maestro YAML and simulator-selector Python syntax parsed.
- Actual authenticated access using the review account remains unverified until the simulator workflow runs. No review password or live session was read or stored in source.

## Simulator verification

In Expo project `studioflowiq-team/studioflowiq-membersstudioflowiq-members`, run `.eas/workflows/verify-members-review.yml` from the candidate branch.

The workflow creates a new Members simulator binary from this source. It first tests email/password editing, changing email, and invalid-invitation handling. It then uses the existing `MAESTRO_REVIEW_EMAIL` and `MAESTRO_REVIEW_PASSWORD` in the Expo `preview` environment to sign in, reach the home, classes, reservations, and account screens, restore the session after relaunch, and sign out. Missing environment values fail the authenticated step explicitly.

The selector logs the actual installed iPhone model and runtime. The tests do not reserve or cancel classes, make purchases, change account details, or delete accounts. This workflow contains no production build or App Store upload job.

## Release handoff

After reviewing simulator artifacts, verify on the actual target device, build a new `member-testflight` binary, and upload it using the existing matching submit profile. The profile increments the remote build number and targets Apple app `6822994842`, bundle `com.studioflowiq.members`.

Replace the inaccessible build in the submission only after the replacement passes verification. Keep the review-account credentials in App Store Connect and describe the exact path: Member email → Continue → Password → Sign in. Do not claim that the existing build 22 has been changed by a source or website update; the native UI requires a replacement binary.
