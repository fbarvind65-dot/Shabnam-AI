# GitHub Plugin OAuth setup

The GitHub card uses an owner-only OAuth authorization-code flow. It requests only `read:user user:email`; it does not request repository access or perform repository writes.

## Vercel environment variables

Configure these in the **Vercel project that serves the Shabnam API routes** (not only the GitHub Pages deployment):

- `GITHUB_CLIENT_ID`: OAuth App client ID.
- `GITHUB_CLIENT_SECRET`: OAuth App client secret.
- `GITHUB_REDIRECT_URI`: exact HTTPS callback URL, `https://YOUR-VERCEL-DOMAIN/api/plugins/github/callback`.
- `SHABNAM_PLUGIN_STATE_SECRET`: a random secret with at least 32 characters.
- `SHABNAM_PLUGIN_ENCRYPTION_KEY`: 32 random bytes encoded as 64 hexadecimal characters.

Create a GitHub OAuth App in GitHub Developer Settings. Set its Authorization callback URL to the exact same value as `GITHUB_REDIRECT_URI`. Keep the client secret private; never put it in frontend code, GitHub commits, chat messages, or screenshots. An authorized adult can help with account/app registration and Vercel secret configuration.

After setting all five values for the correct Vercel environment, redeploy that Vercel project. The GitHub Pages site does not execute these `/api` server routes.

## Security notes

- Only the verified Shabnam owner can start or inspect this connection.
- OAuth state is signed, expires after 10 minutes, and is bound to an HttpOnly SameSite cookie.
- Access tokens are encrypted with AES-256-GCM before being stored in the owner's Firestore integration record.
- The status endpoint returns only the connected GitHub login, never the token.
- Current permission is identity-only (`read:user user:email`). Repository features require a separate least-privilege GitHub App design and explicit permission approval.
