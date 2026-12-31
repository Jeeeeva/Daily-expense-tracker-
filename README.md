# Daily Expense Tracker

A personal, offline-first expense tracker built with HTML/CSS/JavaScript and Capacitor Android. It records expenses locally and can optionally back up the app data to Firebase Firestore.

## Build an Android APK

The repository's **Build APK** GitHub Actions workflow builds a debug APK when code is pushed to `feature/monthly-current-balance` or when the workflow is manually started.

1. Open the repository's **Actions** tab.
2. Select **Build APK** and open the successful run for the commit you want.
3. Download the `daily-expenses-apk` artifact.
4. Extract the ZIP and install `app-debug.apk`.

The build uses the repository's debug signing key. Keep that key stable if you need to install future debug APKs as updates over an existing installation. This is a personal/testing build, not a Play Store release.

## Where your data lives

- Expenses and settings are stored locally in the app's browser storage (`localStorage`) on the device.
- Optional Google sign-in enables automatic Firestore backup under the signed-in user's own `users/{uid}/backup` path.
- Cloud backup is a backup of the app data; it is not a bank connection and does not move money.
- Export a JSON backup from **Settings → Data → Backup (JSON)** before major updates or restore operations.
- CSV export is intended for expense records; JSON backup contains the broader app state.

## Recovery

If a saved payload fails validation on startup, the app keeps the original raw payload as a local recovery copy and loads a safe default state rather than trusting malformed data. Open **Settings → Data → Export recovery copy** to export that raw copy. Keep it until you have recovered or confirmed that the data is not needed.

To restore a JSON backup, use **Settings → Data → Restore backup**. Restore replaces the current local data, so export a backup first and confirm the replacement prompt carefully.

## Recurring expenses

Recurring rules create one expense entry per due month. The app catches up eligible months that were missed while it was not opened. Entries are identified by recurring rule and month so opening the app repeatedly does not create duplicates. Check the generated history after updating recurring rules.

## Expense AI and privacy

Expense AI sends a request to Firebase AI Logic / Gemini when a chat message is submitted. The request includes summaries calculated from the expense history and selected individual transaction details. The AI screen displays a notice that records are sent to Gemini. Do not use the AI feature for records you do not want sent to the configured AI service. See [AI_SETUP.md](AI_SETUP.md).

## Development checks

The GitHub Actions build checks inline JavaScript syntax and undefined variables before building the Android APK. It does not replace on-device testing. In particular, test JSON backup/restore on a spare install before relying on a restore, and verify local notifications on the installed APK.

## Branch safety

Work on `feature/monthly-current-balance`. Do not push experimental changes directly to the stable branch.
