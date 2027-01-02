# GitHub Plugin OAuth setup

The owner-only GitHub integration requests `repo read:user user:email`. This enables Shabnam's private GitHub dashboard to list repositories, open issues, and pull requests. The classic `repo` scope is broad and includes repository write permission at the OAuth-token level; the current Shabnam dashboard only reads repository data and does not expose write actions.

## Vercel environment variables

Configure these in the Vercel project serving the Shabnam API routes:

- `GITHUB_CLIENT_ID`: OAuth App client ID.
- `GITHUB_CLIENT_SECRET`: OAuth App client secret.
- `GITHUB_REDIRECT_URI`: exact HTTPS callback URL, `https://YOUR-VERCEL-DOMAIN/api/plugins/github/callback`.
- `SHABNAM_PLUGIN_STATE_SECRET`: random secret with at least 32 characters.
- `SHABNAM_PLUGIN_ENCRYPTION_KEY`: 32 random bytes encoded as 64 hexadecimal characters.

Keep the client secret private. After deployment, reconnect GitHub and approve the additional repository permission. Existing identity-only tokens do not gain repository access until the owner authorizes again.

## Features

- Owner-only GitHub account connection.
- Encrypted OAuth token storage in Firestore.
- Owner-authenticated API for listing repositories, open issues, and open pull requests.
- Private dashboard at `/github.html`.

## Security

OAuth state is signed, expires after 10 minutes, and is bound to an HttpOnly SameSite cookie. Tokens are encrypted with AES-256-GCM at rest and are never returned to the browser. The API accepts only fixed views (repositories, issues, pulls), validates repository identifiers, and never accepts arbitrary GitHub API paths. All data endpoints require the verified Shabnam owner session.
