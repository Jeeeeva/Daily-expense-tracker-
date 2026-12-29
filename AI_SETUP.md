# Expense AI setup

The Expense AI screen uses Firebase AI Logic with the Gemini Developer API. It does not embed a Gemini API key in the APK or repository.

## Firebase setup

1. Firebase project: `daily-expense-tracker-3879b`.
2. Firebase AI Logic is configured to use the Gemini Developer API.
3. The Android app `io.github.jeeeeva.expenses` is registered in Firebase App Check with **Play Integrity**.
4. For this APK distribution, the Play Integrity settings use **Device integrity** as the minimum device integrity level. The optional `PLAY_RECOGNIZED` and `LICENSED` requirements are not enabled.
5. Do not enable App Check enforcement until a build containing the native App Check SDK has been installed and verified in the Firebase App Check metrics.

## Android implementation

- The Android build includes `@capacitor-firebase/app-check`, which installs the native Firebase App Check Play Integrity SDK.
- At AI initialization, the app initializes native App Check and then bridges its token into the Firebase JavaScript App Check SDK using a custom provider.
- No reCAPTCHA Enterprise site key is required for the Android APK.
- The GitHub Actions workflow builds the APK using the repository's configured debug signing certificate. Its SHA-256 fingerprint must match the fingerprint registered for this Android app in Firebase App Check.

## Testing

1. Build and install the latest APK from `feature/four-tab-ui-redesign`.
2. Open Expense AI and send a short test prompt.
3. Check Firebase Console → App Check → Apps / APIs to confirm requests are being verified.
4. Keep enforcement disabled until successful verified requests are visible. Then enable enforcement for Firebase AI Logic only after confirming the new APK is the one being tested.

## Data and privacy

- The app sends full expense descriptions, amounts, categories, dates, payment methods, and category budgets to Gemini when a chat message is sent. The user explicitly selected full-detail access.
- Chat history is stored in the app's local data and included in the existing optional Firestore backup.
- Expense additions are shown for review and require confirmation before they are saved.
- The AI reads up to the latest 1,000 expense records per request. It does not change or delete existing records.
- AI answers require an internet connection. The normal expense tracker continues to work if Gemini is unavailable.
- Gemini Developer API free-tier access has model-specific request and token quotas and can change. Free does not mean unlimited.
