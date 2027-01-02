# Shabnam GitHub App (read-only private repositories)

The GitHub App integration is implemented with short-lived installation tokens. It does not request the classic OAuth `repo` scope and does not store installation access tokens.

## GitHub App configuration

Create a GitHub App at https://github.com/settings/apps/new and configure:
- App name: any unique name; use its generated slug for `GITHUB_APP_SLUG`.
- Homepage URL: `https://shabnam-ai-gamma.vercel.app/`
- Callback / Setup URL: `https://shabnam-ai-gamma.vercel.app/api/plugins/github/install-callback`
- Where can this GitHub App be installed: Any account (or only your account if GitHub offers that choice).
- Webhook: disable it if GitHub permits; Shabnam does not use webhooks.
- Repository permissions: Metadata Read-only (required), Issues Read-only, Pull requests Read-only. Contents Read-only is optional and not used by this dashboard.
- No write permissions.

After creation, generate a private key and install the app only on the repositories you want Shabnam to read.

## Vercel environment variables

Add these as Production (and Preview only if testing previews):
- `GITHUB_APP_ID`: numeric App ID.
- `GITHUB_APP_SLUG`: generated URL slug from the app page.
- `GITHUB_APP_PRIVATE_KEY`: complete PEM private key, including BEGIN/END lines. In Vercel, paste the PEM as a multiline value. Never share it in chat or commit it to GitHub.

Keep existing OAuth variables unchanged. Redeploy after adding variables.

## Routes

- `POST /api/plugins/github/install-start`: owner-authenticated redirect URL.
- `GET /api/plugins/github/install-callback`: validates signed state, verifies installation, and stores installation ID.
- `GET /api/plugins/github/data?view=repositories`: lists installed repositories.
- `GET /api/plugins/github/data?view=issues&repo=owner/name` and `view=pulls`: read open issues / pull requests.

Private access is not active until the GitHub App exists, is installed, the Vercel variables are configured, and the production flow is tested.
