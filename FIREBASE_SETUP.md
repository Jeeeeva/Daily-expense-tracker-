# Firebase cloud backup setup

The app keeps localStorage as its offline-first copy and uses Google Authentication plus Cloud Firestore for per-account backup/restore.

## Firestore rules

Publish the contents of `firestore.rules` in Firebase Console → Firestore Database → Rules, then click Publish. The rules restrict each signed-in user to their own `users/{uid}/backup/*` documents.

## Android build

GitHub Actions copies `google-services.json` into the generated Android app and configures the Google Services Gradle plugin. Google Sign-In uses the SHA-1 fingerprint already registered in Firebase.

## Important behaviour

- Signing in with an empty local database restores the account's cloud snapshot.
- Signing in with local expenses and an existing cloud snapshot merges expense IDs, keeping local values for duplicate IDs.
- Every local save schedules a debounced cloud snapshot upload.
- JSON export/restore remains available as a manual backup.
- The backup is split into multiple Firestore documents to avoid the 1 MiB document limit.

The first successful sign-in and sync must be tested on the installed APK. A green GitHub build alone does not prove that Firebase rules or Google Sign-In are configured correctly.
