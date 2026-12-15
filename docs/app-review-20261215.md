# VayHaven Management and Guest review candidate — December 15, 2026

## Source provenance

The baseline is the exact committed `mobile/` tree from VayHaven Site commit `649ac750cd30f04a77e59fd4481f0c67ca487d4d`, whose tree ID is `39140e73f397a97ef34ede47c700348141c49371`. Its package version is 1.0.3. The earlier native GitHub release `release/vay-verified-20261105` at `1f876e2173298a3836e73362c267fd21725df725` is version 1.0.1. Importing the current Site source into a separate baseline keeps this candidate's review diff focused on the new fixes and verification tooling.

Expo identifies Management build 10 (`9c7e6a6f-d741-419d-860b-8bd32efb62ae`, profile `management-testflight`, SDK 57) with Site commit `e04f9222cb1935d5a0cc0773a94f8bd60f07a0ee`. That commit's `mobile/` tree is also `39140e73f397a97ef34ede47c700348141c49371`: a direct Git diff against the current Site baseline is empty. Thus the imported baseline matches the reviewed Management build's native source. Guest build provenance must still be checked separately before a replacement distribution build.

## Candidate behavior and dependencies

Support → My account → Open account settings opens the authenticated personal account page in the matching Management or Guest portal. The native WebView rejects direct navigation to the software billing endpoint. Physical reservation/payment-provider navigation remains supported.

The corresponding web release is `2026-12-15-account-deletion-native-review`. It adds Management's My account entry; enables personal account deletion for guest, owner, company-management and property-care roles; hides company registration and software subscription checkout in native context; and rejects those native API operations. Personal invitation activation remains available.

Personal deletion retains current-password verification, optional MFA, and typed DELETE confirmation. It erases the personal login/profile, sessions, notification registrations, personal messages and personal uploads. Company reservations, financial obligations and staff-uploaded shared property/work documents remain under the published retention policy. Another person's account is never a deletion target.

A last company administrator can appoint a successor or explicitly confirm deletion of only their personal account while retaining company records and agreements. The latter requires an active platform administrator with existing cross-company access, checked atomically. Changes in role, password, MFA, work data, other administrators or platform custody can abort a stale deletion request. Platform-wide administrator roles are outside this customer-account deletion operation.

Deploy and verify the matching web release before running authenticated native checks. This native candidate alone cannot add the server-side deletion flow to an older website.

## Simulator checks without live deletion

The two manual workflows build only simulator candidates; neither submits an app nor creates a distribution release:

```sh
EXPO_PUBLIC_APP_VARIANT=management eas workflow:run .eas/workflows/verify-management-account.yml
EXPO_PUBLIC_APP_VARIANT=guest eas workflow:run .eas/workflows/verify-guest-account.yml
```

Use the matching existing Expo project. Set dedicated `MAESTRO_REVIEW_EMAIL` and `MAESTRO_REVIEW_PASSWORD` values in that project's preview environment. Do not commit them or use the platform owner's account. The Management account should be a normal company-management user; the Guest account must be an invited guest. The workflow aborts if credentials are absent. If MFA is enabled, this scripted sign-in needs a separate deliberate verification step and must not silently bypass MFA.

The flow signs in, navigates to deletion confirmation, records the controls, then chooses Keep my account. It never enters the current password or DELETE in the deletion form and never taps Permanently delete my account. The simulator selection script prefers the iPhone 17 Pro Max and logs the actual model/runtime used. Test output is simulator evidence only.

Local verification covers the native link tests and isolated web tests. An unrun workflow is not a passed simulator check.

## Physical-device evidence still required by Apple

Use dedicated disposable accounts in an isolated test company. On a real iPhone, record opening the app, signing in, navigating to My account, reading the deletion/retention explanation, completing password/MFA and typed DELETE (plus the last-administrator acknowledgement when applicable), submitting, and the final Account deleted screen. Demonstrate sign-in no longer works with the deleted account. Do not delete a live customer, company owner, or the shared App Review login to create the recording. Keep the separate review login valid for Apple's subsequent review.

The existing demo property-management login is the only company administrator in its demo company. Its deletion screen therefore includes the account-only retention acknowledgement. The Guest review login is a guest account. These facts were checked read-only; no live account was deleted or altered for this change.

## Reference documentation

- [Expo workflow syntax and environment variables](https://docs.expo.dev/eas/workflows/syntax/)
- [Expo simulator/Maestro jobs and hooks](https://docs.expo.dev/eas/workflows/pre-packaged-jobs/)
