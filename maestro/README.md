# Authentic App Store screenshots

These flows run the actual `com.volleza.app` iOS simulator application and sign
in through its existing website login form. They browse member home, court
availability, the calendar, and activities. They do not confirm a reservation,
register for an activity, initiate payment, or upload anything to App Store
Connect. The new workflows are manual and have no submit job.

## Configure review access

In the Volleza Expo project's **production** environment, add
`MAESTRO_REVIEW_EMAIL` and `MAESTRO_REVIEW_PASSWORD` as secret variables. Use an
existing, dedicated **member** demonstration/review account with representative
fictional records and working credentials. An owner or administrator account
redirects to another portal and will fail the member-flow assertions. If the
account requires MFA, use a suitable dedicated review account; the flow does not
disable or bypass MFA.

Credentials are consumed at runtime and are not in Git. Screen recording is
disabled and screenshots are taken only after sign-in. Treat Maestro logs and
debug artifacts as private because they may contain sign-in input metadata.

Deploy the companion website native software-purchase policy before running the
final capture. The simulator app loads `https://volleza.com` just as production
does. The website deployment is a separate required step.

## Run and collect

Run `.eas/workflows/review-volleza-screenshots.yml` on this branch. It builds the
`screenshots` profile once and then runs the same flow on two devices. Device
names are inputs so they can be matched to the simulator names listed in the
job logs. Defaults are iPhone 16 Pro and iPad Pro (12.9-inch) (6th generation),
which target the 1206×2622 and 2048×2732 portrait screenshot sizes.

If a device name is unavailable or a UI selector needs adjustment, keep the
completed simulator build ID and run
`.eas/workflows/recapture-volleza-screenshots.yml` with that `build_id` and the
correct device names. This avoids another build. An available 13-inch iPad may
be used for the 13-inch App Store set; keep its native pixel size and remove or
replace stale device-specific screenshot overrides in App Store Connect.

Each Maestro job's **Maestro Test Results** artifact contains four PNG captures
named `Volleza-iPhone-*` or `Volleza-iPad-*`. Check every image for loaded data,
correct layout, the native app shell, and absence of personal customer data or
errors. A successful flow alone is not evidence that an image is suitable for
the store. Do not upload empty/error screens. Do not resize a capture from a
different device to pretend it came from the requested device class.

The flow uses labels present in the current website source, not hard-coded tap
coordinates. It has been parsed locally but still requires execution on the
chosen EAS simulator image to verify its accessibility selectors and output.

## References

- [EAS Maestro jobs and artifacts](https://docs.expo.dev/eas/workflows/pre-packaged-jobs/)
- [EAS workflow environment variables](https://docs.expo.dev/eas/workflows/environment/)
- [App Store screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)
