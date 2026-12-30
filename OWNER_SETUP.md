# Shabnam Owner Authority setup

This change makes the app Owner-only. It does not place passwords, service-account keys, or setup keys in source control.

## Required Vercel environment variables

Set these for **Production, Preview, and Development** as appropriate:

- `FIREBASE_SERVICE_ACCOUNT_JSON`: the complete Firebase service-account JSON for the same Firebase project used by the app. Keep it secret; never commit it or paste it into chat.
- `SHABNAM_OWNER_SETUP_KEY`: create a long, unique random secret (at least 32 characters) and store it only as a Vercel environment variable. Enter the same value once in the First Owner Setup screen.

Redeploy after adding the variables. The Owner API intentionally returns a configuration error until these server-side secrets exist.

## First Owner setup

1. Open the deployed Shabnam app.
2. Choose First Owner Setup.
3. Enter your email, choose a strong password, and enter the Vercel setup key.
4. The server verifies the Firebase ID token and setup key, atomically reserves `system/owner`, then assigns the Firebase custom claim `owner: true`.
5. After activation, all further Owner registration attempts are rejected. Only the matching Owner UID can use `/api/chat`.

An existing Firebase account can be used during first setup: if account creation reports that the email already exists, sign in with that account and submit the setup key.

## Important

- `AS63AS` is a chat command that activates the Owner Mode UI only after the server has authenticated the Owner. It is not a password or authentication secret.
- Firebase client-side sign-up may still be technically enabled in Firebase Authentication, but additional accounts cannot claim Owner access and the app/API reject non-Owner accounts.
- The server-side Firebase service account must remain private. Do not expose it in browser code, GitHub, or screenshots.
- This is a single-owner access gate; it does not automatically make the Firebase project or Vercel deployment private from the internet. Protect hosting access and database rules separately.

## Firestore client rules

The Admin SDK bypasses Firestore client rules. Keep the owner registry server-only. Ensure no broad client rule grants access to `system/owner`; for example, in the ruleset use an explicit deny (and ensure no other overlapping allow rule grants access):

```text
match /system/owner {
  allow read, write: if false;
}
```
