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

## Model verification

The configured model ID, `gemini-3.5-flash-lite`, is listed as a stable Firebase AI Logic model. Firebase's current thinking-level documentation lists `MINIMAL` as supported for Gemini 3.x Flash-Lite models. The current JSON response configuration is retained. Model availability and quotas can change, so recheck the official [supported models](https://firebase.google.com/docs/ai-logic/models) and [thinking configuration](https://firebase.google.com/docs/ai-logic/thinking) pages before future model changes.

## App Check enforcement and API key restriction

Do not enable enforcement until the installed APK has successfully produced verified App Check requests in Firebase Console metrics. After confirming that, enable enforcement for Firebase AI Logic only. Restrict the Android API key in Google Cloud Console to the Android application ID `io.github.jeeeeva.expenses` and the SHA-1 signing certificate fingerprint used by the installed APK. Do not copy a fingerprint from a different signing key.

## Testing

1. Build and install the latest APK from `feature/four-tab-ui-redesign`.
2. Open Expense AI and send a short test prompt.
3. Check Firebase Console → App Check → Apps / APIs to confirm requests are being verified.
4. Keep enforcement disabled until successful verified requests are visible. Then enable enforcement for Firebase AI Logic only after confirming the new APK is the one being tested.

## Data and privacy

- The app sends full expense descriptions, amounts, categories, dates, payment methods, and category budgets to Gemini when a chat message is sent. The Expense AI screen displays a notice in the footer that your records are sent to Gemini when you chat. There is no separate per-request consent dialog or privacy toggle in the current app.
- Chat history is session-only (kept in memory for the current app session) and is **not** stored in localStorage or included in the optional Firestore backup.
- Expense additions, edits, and deletions (including money-added deletions) are shown for review and require explicit user confirmation before they are saved, updated, or deleted. Every confirmed change supports Undo via the toast.
- For each chat request, the app calculates monthly, category, and month/category totals from the full expense history. It also sends up to the latest 120 individual expense records plus up to 100 matching records (deduplicated) as transaction-level context, along with recent and matching money-added records and the latest 8 chat messages.
- AI answers require an internet connection. The normal expense tracker continues to work if Gemini is unavailable.
- Gemini Developer API free-tier access has model-specific request and token quotas and can change. Free does not mean unlimited.
