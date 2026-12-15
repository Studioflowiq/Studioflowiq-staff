# Authentic App Store screenshots

These flows run the actual `com.volleza.app` iOS simulator application and sign
in through its existing website login form. They detect the portal actually
assigned to the existing App Review account. Member access captures home,
court availability, calendar, and activities; owner/manager/admin workspace
access captures the dashboard, court schedule, operations desk, and events;
front-desk access captures only tools already visible to that account.
These screenshot flows do not confirm a reservation, register for an activity,
initiate payment, or upload anything to App Store Connect. Screenshot workflows
are manual and contain no submit job.

## Configure review access

In the Volleza Expo project's **production** environment, add
`MAESTRO_REVIEW_EMAIL` and `MAESTRO_REVIEW_PASSWORD` as secret variables. Enter
the existing App Review demonstration account's actual values securely; do not
copy a masked display placeholder. The flow follows the assigned portal and
does not infer its role from the email address. It neither creates accounts nor
switches roles nor fabricates demonstration records. If that existing account
requires MFA, verification needs the existing account's normal approved access;
the flow does not disable or bypass MFA.

These exact names are required. Maestro automatically imports shell variables
with the `MAESTRO_` prefix; no extra command-line credential arguments are needed.
The preparation hook reports only whether each variable is configured and fails
before boot/sign-in if either is missing or contains a redacted/masked placeholder.
It never prints their values.

Credentials are consumed at runtime and are not in Git. Screen recording is
disabled and screenshots are taken only after sign-in. Treat Maestro logs and
debug artifacts as private because they may contain sign-in input metadata.

Deploy the companion website native software-purchase policy before running the
final capture. The simulator app loads `https://volleza.com` just as production
does. The website deployment is a separate required step.

## Run and collect

The scene-support simulator build `9f710f66-d236-4889-bdb7-2ce5aabb57c8`
compiled successfully from `eb4320718e108d8d217e618131a3e2f49df469f3`.
Reuse that binary for the current launch checks and captures. Subsequent changes
to the harness do not require another application build. Both the build profile
and Maestro jobs pin `macos-tahoe-26.6-xcode-27.1`.

Run `.eas/workflows/verify-volleza-launch.yml` to check anonymous native launch
and portal navigation without using any review credentials. It verifies the
actual screenshot hardware on iOS 27.0 and iPhone Duo on iOS 27.1. These login
images are explicitly diagnostic evidence, not App Store screenshots. Once the
real review secrets have been entered securely, run the authenticated recapture
workflow on the same compiled build.

The earlier simulator build `d0abb1e4-29e8-43e1-b8ea-e317cda5999a` came from
commit `e97a9b8cef8ad7f5b0de369a5a4c2e8719abeeca`, before the scene-support
setting. Keep it as diagnostic evidence; it is not the new lifecycle candidate.

The December 15 initial run confirmed iPhone 16 Pro on iOS 18.3 at native
1206×2622 pixels. It stopped at the missing `MAESTRO_REVIEW_EMAIL` assertion,
before app launch. Its iPad job found no pre-created simulator with the requested
name. Neither failure establishes an application defect.

The `after_checkout` hook inventories installed hardware types, runtimes, and
devices, then creates a uniquely named simulator using the exact requested
hardware type and a compatible installed runtime. The subsequent EAS boot step
uses that stable name. Defaults remain iPhone 16 Pro and iPad Pro (12.9-inch)
(6th generation), targeting 1206×2622 and 2048×2732 portrait pixels. A missing
hardware type or compatible runtime produces an explicit error and inventory;
there is no silent substitution of another device class.

The actual runner inventory explains the explicit runtime choice: installed
iOS 27.0 supports iPhone 16 Pro and iPad Pro (12.9-inch, 6th generation), while
the installed iOS 27.1 runtime supports only iPhone Duo. Authenticated capture
inputs therefore default to iOS 27.0 for the requested native pixel sizes.
Unsupported model/runtime pairings still fail; the script does not silently
substitute hardware or fall back to another OS. The separate Duo launch check
covers iOS 27.1 without presenting its images as another device's screenshots.

For a future native application change, run
`.eas/workflows/review-volleza-screenshots.yml` to compile and capture the new
candidate. A successful boot alone does not prove application launch; the flow
must launch and sign into the real app before capturing any store image.

If a device name is unavailable or a UI selector needs adjustment, keep the
new completed simulator build ID and run
`.eas/workflows/recapture-volleza-screenshots.yml` with that `build_id` and the
correct device names. This avoids another build. An available 13-inch iPad may
be used for the 13-inch App Store set; keep its native pixel size and remove or
replace stale device-specific screenshot overrides in App Store Connect.

Each successful job adds a **Volleza-iPhone-review-screenshots** or
**Volleza-iPad-review-screenshots** artifact with four original PNG captures
(or at least two available front-desk tools),
the device/runtime inventory, and a manifest of build ID, harness commit,
hardware type, actual captured portal, pixel dimensions, and SHA-256 hashes. The collector reads PNG
dimensions and copies the original bytes without cropping or resizing. It
rejects captures outside the required size. The broader **Maestro Test Results**
artifact remains available for diagnosing failed flows and should stay private.

Check every image for loaded data,
correct layout, the native app shell, and absence of personal customer data or
errors. A successful flow alone is not evidence that an image is suitable for
the store. Do not upload empty/error screens. Do not resize a capture from a
different device to pretend it came from the requested device class.

The flow uses labels present in the current website source, not hard-coded tap
coordinates. It has been parsed locally, but authenticated selectors and the
iPad creation step still require execution on the EAS runner. A workflow pass
does not replace visual inspection of the actual captured screens.

## Separate production build and upload

After native launch and authenticated workflows have passed, manually run
`.eas/workflows/build-volleza-production.yml`. It uses the existing `production`
profile, whose remote iOS build number increments automatically.

After that production candidate is reviewed, manually run
`.eas/workflows/upload-volleza-testflight.yml` with its exact production build ID.
The existing submit profile targets App Store Connect app `6829929946`, Apple
team `UCLH3R22ZQ`, and bundle `com.volleza.app`. This uploads to App Store Connect;
it does not select a release, submit for App Review, or enable automatic release.
Neither production workflow is triggered by a push or by the screenshot job.

## References

- [EAS Maestro jobs and artifacts](https://docs.expo.dev/eas/workflows/pre-packaged-jobs/)
- [EAS workflow environment variables](https://docs.expo.dev/eas/workflows/environment/)
- [App Store screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)
- [Expo SDK 57 UIKit scene support](https://docs.expo.dev/versions/v57.0.0/sdk/build-properties/#pluginconfigtypeios)
- [Expo maintainers' Xcode 27 migration instructions](https://github.com/expo/expo/issues/46664)
