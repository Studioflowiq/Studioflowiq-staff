# Physical-device deletion recordings for Apple

Make one complete recording for VayHaven Management and a separate recording for VayHaven Guest. Use a real iPhone with the exact replacement build intended for App Review. The current targets are Management version 1.0.3 and Guest version 1.0.1, each with its newly incremented build number. Confirm the installed build in TestFlight before recording.

The recording must use a dedicated disposable account in an isolated test company. Keep the shared App Review login and live customer/company-owner accounts intact. The simulator workflows only inspect confirmation and cancel; they do not produce the completed deletion evidence Apple requested. The older Vendor recording demonstrates a different app and does not replace either recording below.

## Before recording

Have the disposable account’s current password available. If it uses MFA, have a current authenticator code available without displaying the recovery-code list. Activate the account through its existing personal invitation beforehand so the recording can start with sign-in. The Management account should be an ordinary company-management user, or a disposable company administrator if demonstrating the explicit last-administrator choice. The Guest account must be an invited guest linked to a test stay.

Start iPhone Screen Recording and then open the app. Keep the sequence continuous through the final confirmation. Password fields mask their contents; avoid showing password-manager screens or unrelated account information. If a network or storage error appears, resolve it before claiming successful deletion.

## Recording 1 — VayHaven Management

1. Open **VayHaven Management** and show its native home screen.
2. Tap **Open management →**. Enter the disposable management account’s email and password, plus an authenticator code if enabled, then tap **Sign in**. Show that the management workspace opened.
3. Tap the native **Support** tab. Under **My account**, tap **Open account settings**. This opens the same signed-in personal account screen; the web workspace’s **My account** button is another route.
4. Scroll past the account information and password-change panel to **Delete account**. Show the explanation that personal account data will be removed while company records and agreements remain.
5. Tap **Delete my account**. Wait for **Confirm permanent deletion**.
6. If the disposable user is the last company administrator, show the additional explanation and select **Delete only my personal account. I understand no company administrator will remain, and the company’s records, agreements and other users will be retained.** This option requires active platform custody; it does not require another employee. Ordinary managers do not see this checkbox.
7. In the deletion form, enter **Current password**, enter an **Authenticator or recovery code · if enabled** when required, and type **DELETE** in **Type DELETE to confirm**.
8. Tap **Permanently delete my account**. This is the actual irreversible action; use only the disposable account.
9. Show **Account deleted**, the message that sign-in/profile have been permanently removed and all devices signed out, and the file-removal status. If **Check file removal** is shown, use it until removal is confirmed. Keep the final confirmation readable in the recording.
10. Tap **Return to sign in** and try the same deleted credentials once. Show the rejected sign-in message. Stop the recording.

## Recording 2 — VayHaven Guest

1. Open **VayHaven Guest** and show its native home screen.
2. Tap **Open my stay →**. Enter the disposable guest account’s email and password, plus an authenticator code if enabled, then tap **Sign in**. Show that the guest portal opened.
3. Tap the native **Support** tab, then **My account → Open account settings**. The guest portal’s **My account** tab is another route.
4. Scroll to **Delete account**. Show the explanation of personal deletion and retained reservation/payment obligations.
5. Tap **Delete my account** and wait for **Confirm permanent deletion**. A Guest account does not have the company-administrator acknowledgment.
6. Enter **Current password**, the authenticator code if enabled, and **DELETE** in the confirmation field.
7. Tap **Permanently delete my account**.
8. Show **Account deleted**, the sign-out/profile-removal confirmation, and completed personal-file removal. If removal is pending, use **Check file removal** until it is confirmed.
9. Tap **Return to sign in**, attempt the same deleted credentials once, and show that sign-in fails. Stop the recording.

## After recording

Keep the two files separate and include the app, installed version/build, and date in their filenames. Example labels are `VayHaven-Management-Deletion-1.0.3-BUILD-DATE.mp4` and `VayHaven-Guest-Deletion-1.0.1-BUILD-DATE.mp4`; replace BUILD and DATE with the observed values. Attach each recording to that app’s review correspondence and state the actual device model, iOS version, app version, and build number used.

Do not describe either recording as complete until it shows the successful final Account deleted screen. Keep the separate non-disposable App Review credentials valid for Apple’s own testing. Account deletion does not cancel a company agreement, reservation, payment, or invoice, and it must not be presented as company deletion.
