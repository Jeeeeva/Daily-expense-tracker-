# Expense AI setup

The Expense AI screen uses Firebase AI Logic with the Gemini Developer API. It does not embed a Gemini API key in the APK or repository.

## One-time Firebase setup

1. Open the Firebase project `daily-expense-tracker-3879b`.
2. Open **AI Services → AI Logic** and select **Get started**.
3. Choose **Gemini Developer API** and keep the project on the Spark plan. Do not link a billing account if you want to stay on the free tier.
4. In Google Cloud Console, create a **reCAPTCHA Enterprise** site key for the app's WebView origin.
5. In Firebase Console, open **App Check**, register/configure the web app with the reCAPTCHA Enterprise provider, and use the same site key.
6. Confirm that App Check enforcement is enabled for **Firebase AI Logic**.
7. Build/install the APK from this branch. Open **Home → Ask Expense AI** or **Settings → Expense AI Assistant**.
8. Paste the public reCAPTCHA Enterprise site key into the setup field and choose **Save and restart**.

The site key is a public client identifier, not a Gemini API key. Never paste a Gemini API key into the app or commit one to GitHub.

## Important

- The app sends full expense descriptions, amounts, categories, dates, payment methods, and category budgets to Gemini when you send a chat message. The user explicitly selected full-detail access.
- Chat history is stored in the app's local data and is included in the existing optional Firestore backup.
- Expense additions are shown for review and require confirmation before being saved.
- The AI reads up to the latest 1,000 expense records per request. It does not change or delete existing records.
- AI answers require an internet connection. The normal expense tracker continues to work if Gemini is unavailable.
- Gemini Developer API free-tier access has model-specific request and token quotas and can change. Free does not mean unlimited.
- The project uses App Check to protect direct client-side AI requests. Do not disable App Check to bypass setup errors.
