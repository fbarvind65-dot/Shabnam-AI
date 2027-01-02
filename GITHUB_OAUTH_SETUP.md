# Shabnam GitHub integration

## Current status

The existing GitHub OAuth App connection is identity/public-data only. It does not grant private repository access. Do not add the classic OAuth `repo` scope for this read-only dashboard: GitHub documents that this scope includes repository write capabilities.

## Read-only private repository access (GitHub App)

A GitHub App must be created and installed by the account owner before private access can be enabled. The current repository does not contain a GitHub App ID, app slug, private key, or installation ID configuration, so private access cannot be activated from code alone.

Configure the GitHub App with the minimum repository permissions:
- Metadata: Read-only (required)
- Contents: Read-only (only if Shabnam needs to inspect source files)
- Issues: Read-only
- Pull requests: Read-only

Install it only on the repositories Shabnam should be allowed to read. Do not grant write permissions.

GitHub Apps use fine-grained permissions and installation tokens; an installation can be limited to selected repositories. See:
- https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/choosing-permissions-for-a-github-app
- https://docs.github.com/en/apps/using-github-apps/installing-your-own-github-app
- https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app-installation

## Existing OAuth environment variables

The existing OAuth connection still uses:
- `GITHUB_CLIENT_ID`
- `GITHUB_CLIENT_SECRET`
- `GITHUB_REDIRECT_URI`
- `SHABNAM_PLUGIN_STATE_SECRET`
- `SHABNAM_PLUGIN_ENCRYPTION_KEY`

Keep all secret values private. Do not replace or rotate the encryption key while encrypted integration tokens remain stored.

## Pending implementation

After the GitHub App has been created and installed, the backend still needs its App-authentication flow, secure private-key storage, installation selection, and short-lived installation-token handling. The dashboard intentionally does not offer a misleading "Enable private access" button until that flow exists and is tested.
