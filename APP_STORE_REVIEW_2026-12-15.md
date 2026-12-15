# Volleza review remediation — December 15, 2026

## Review findings

The review reported that the 6.3-inch iPhone and iPad Pro (2nd generation)
screenshots did not show the app in use in the majority of the images (2.3.3),
and that a paid plan could be purchased in the app without Apple In-App Purchase
(3.1.1). The provided attachment and the two saved November 3 screenshots show
the sign-in screen. They are not adequate replacements for an in-use screenshot
set.

## Source fixes prepared

EAS identifies reviewed build 1.0.0 (7), build ID
`6ee31d00-cc6b-4437-bc2c-d89d9181d4c3`, with source commit
`fe7e306d30dceb3deefc72393f8d15f2abd6d5d4` and its `mobile/` directory. That
complete mobile tree matches the current Volleza Site mobile source byte-for-byte.
The candidate imports this reviewed implementation, preserving the Team/workforce
tab, workforce push handling, and Diadem role-aware native header. The earlier
standalone release baseline lacked these features and must not be built as the
final candidate. File hashes are recorded in
`docs/build-7-source-provenance.json`.

The WebView now identifies itself with `VollezaNative/1.0`, sets native mode
before page content loads, hides software purchase promotions, and rejects
navigation to the software pricing page. It continues to allow the club's
physical-service payment flows and the existing software subscription status
page. Navigation tests check those distinctions and the existing origin rules.

The companion Volleza website source has a permanent native software purchase
policy. The billing service recognizes the explicit native marker and older
WKWebView user agents. It rejects software checkout and plan changes before
contacting Square, including when a checkout URL has already been cached. Native
responses omit catalog offers and checkout URLs. Existing agreement status,
payment reconciliation, and cancellation remain available. The change does not
alter prices or the APIs for court reservations, physical club memberships,
lessons, invoices, or retail purchases.

These are source changes. A JavaScript bundle export is not a signed iOS build
or evidence of device testing, TestFlight upload, or App Store approval.

The current review candidate also opts Expo SDK 57 into the UIKit scene
lifecycle using `expo-build-properties` 57.0.24 and
`ios.enableSceneSupport: true`. This is the official migration required for an
SDK 57 app built with Xcode 27. Production and screenshot profiles now pin
Xcode 27.1. Actual runner inventory supports the requested screenshot hardware
on iOS 27.0; the separately installed iOS 27.1 runtime supports only iPhone Duo,
which has its own anonymous launch check. The existing role navigation,
workforce notifications, scanner, and software-payment guards are unchanged by
this lifecycle configuration. A new native build is required to validate it.

## Validation completed

- Native navigation and preserved workforce/role behavior tests: 5 passed.
- Native TypeScript check: passed.
- Native iOS JavaScript/Hermes bundle export: passed (664 modules).
- UIKit scene prebuild: generated `UIApplicationSceneManifest` with
  `EXExpoAppSceneDelegate` and an `ExpoReactNativeFactoryProvider` AppDelegate;
  the legacy AppDelegate window/startup code is absent. Runtime launch on
  iOS 27 remains to be verified using the successfully compiled simulator build
  `9f710f66-d236-4889-bdb7-2ce5aabb57c8`.
- Website billing and native-policy tests: 11 passed, including preventing a
  cached software checkout URL from initiating a provider operation and retaining
  existing-customer cancellation.
- Website TypeScript check: passed.

## Remaining release work

1. Deploy the companion website policy and verify the deployed native billing
   responses, along with a normal physical-service payment flow in test mode.
2. Confirm the final native source and build an incremented production iOS
   version. The existing EAS production profile uses remote build numbers and
   `autoIncrement`. The manual `build-volleza-production.yml` workflow builds
   this candidate; the separate `upload-volleza-testflight.yml` workflow uploads
   an explicitly selected verified production build using the existing Apple
   app ID and submit profile. Neither selects a release or submits App Review.
3. On that candidate, verify club/member access, a physical booking or invoice
   flow, the scan feature, and software status/cancellation. Confirm that no
   software purchase or upgrade path remains accessible in the app.
4. Capture real authenticated app screens on an iPhone and iPad: member home,
   court availability/booking, club operations, and scan/check-in as applicable.
   Use legitimate demonstration records. Do not reuse login-only images or
   simulate native screens using marketing graphics. Replace the screenshot
   sets called out in review, including all affected localizations/device sets.
   The capture harness follows the existing review account's assigned portal,
   including member, club operations, or available front-desk tools. Actual
   review secrets must be entered securely; redacted placeholders are rejected.
5. Add a review explanation that accurately describes the software customer
   model, physical transactions, and the tested build. Provide working review
   access. Resubmit only after the deployed behavior and assets match the claims.

## Payment model and policy assessment

In the current website source, software agreements belong to records in
`vol_organizations`. Only a platform administrator or a club owner associated
with an organization can access software billing. An administrator assigns the
agreement and the club owner authorizes recurring payment. Member-facing court
and club payments use separate APIs.

This supports explaining Volleza as organizational club software, but source
roles alone do not prove eligibility for every App Store payment exception.
Apple's 3.1.3(c) depends on the actual enterprise sales/access model. Individual
consumer software subscriptions require a separate IAP assessment. Physical
goods/services consumed outside the app fall under 3.1.3(e); that does not make
the Volleza software subscription a physical service. Do not claim a general
free-companion exemption under 3.1.3(f).

If Volleza is intended to sell software access to individual consumers inside
the iOS app, this source policy is not a replacement for implementing StoreKit
products, entitlement validation, restore purchases, and subscription management.

## Review reply draft — use only after release verification

> We have removed software-plan purchase and upgrade flows from the iOS app.
> Native requests cannot create or retrieve a software checkout link. Existing
> organizational customers can view their agreement status and cancel future
> renewals. We have retained payment flows for physical club services, including
> court bookings and club services delivered outside the app.
>
> Volleza's software agreements are assigned to club organizations and authorized
> by the organization's owner. Please assess the organizational access model
> described in our review notes under 3.1.3(c), and the physical-service payments
> under 3.1.3(e). We are not treating the software subscription as a physical
> club-service purchase.
>
> We have also replaced the affected iPhone and iPad screenshots with captures
> showing the app's actual authenticated workflows. The selected build and the
> review account details are listed in the review notes.

Do not send the screenshot/build claims above until those steps are completed.

## Primary references

- [App Review Guidelines — 2.3.3 and 3.1](https://developer.apple.com/app-store/review/guidelines/)
- [App Store Connect screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)
- [Expo EAS workflow jobs and simulator/Maestro artifacts](https://docs.expo.dev/eas/workflows/pre-packaged-jobs/)
- [Expo SDK 57 UIKit scene migration](https://github.com/expo/expo/issues/46664)
