const { getAdminServices } = require("../../../lib/firebase-admin");
const { config, verifyState, encryptToken } = require("../../../lib/github-oauth");

function cookies(req) {
  return Object.fromEntries(String(req.headers.cookie || "").split(";").map((part) => {
    const index = part.indexOf("=");
    if (index < 0) return ["", ""];
    try { return [part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1).trim())]; }
    catch { return [part.slice(0, index).trim(), ""]; }
  }).filter(([key]) => key));
}

function finish(res, status, reason) {
  res.setHeader("Set-Cookie", "shabnam_gh_nonce=; HttpOnly; Secure; SameSite=Lax; Path=/api/plugins/github; Max-Age=0");
  const suffix = reason ? "&reason=" + encodeURIComponent(reason) : "";
  return res.redirect(303, "/?plugin=github-" + status + suffix);
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  if (req.method !== "GET") return res.status(405).end();
  const setup = config();
  if (!setup.ok) return finish(res, "setup-required", "config");
  if (req.query.error) return finish(res, "failed", "github-denied");
  const payload = verifyState(req.query.state);
  const cookie = cookies(req).shabnam_gh_nonce;
  if (!payload || !cookie || cookie !== payload.nonce || typeof req.query.code !== "string") return finish(res, "failed", "state-or-cookie");
  try {
    const services = getAdminServices();
    const ownerSnap = await services.db.doc("system/owner").get();
    const owner = ownerSnap.exists ? ownerSnap.data() : null;
    if (!owner || owner.status !== "active" || owner.uid !== payload.uid) return finish(res, "failed", "owner-mismatch");

    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { "Accept": "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: process.env.GITHUB_CLIENT_ID, client_secret: process.env.GITHUB_CLIENT_SECRET, code: req.query.code, redirect_uri: process.env.GITHUB_REDIRECT_URI })
    });
    const tokenData = await tokenResponse.json().catch(() => ({}));
    if (!tokenResponse.ok || !tokenData.access_token) {
      const oauthError = typeof tokenData.error === "string" ? tokenData.error : "unknown";
      const safeReason = ["incorrect_client_credentials", "bad_verification_code", "redirect_uri_mismatch", "application_suspended"].includes(oauthError) ? "token-" + oauthError : "token-exchange";
      console.error("GitHub token exchange rejected:", oauthError);
      return finish(res, "failed", safeReason);
    }

    const profileResponse = await fetch("https://api.github.com/user", {
      headers: { "Accept": "application/vnd.github+json", "Authorization": "Bearer " + tokenData.access_token, "X-GitHub-Api-Version": "2022-11-28" }
    });
    const profile = await profileResponse.json().catch(() => ({}));
    if (!profileResponse.ok || !profile.id || !profile.login) return finish(res, "failed", "github-profile");

    await services.db.doc("users/" + payload.uid + "/integrations/github").set({
      provider: "github",
      providerUserId: String(profile.id),
      login: String(profile.login).slice(0, 100),
      avatarUrl: typeof profile.avatar_url === "string" ? profile.avatar_url : null,
      token: encryptToken(tokenData.access_token),
      scopes: typeof tokenData.scope === "string" ? tokenData.scope.split(",") : [],
      connectedAt: services.fieldValue.serverTimestamp(),
      status: "connected"
    });
    return finish(res, "connected");
  } catch (error) {
    console.error("GitHub OAuth callback failed:", error.code || error.name || "unknown");
    return finish(res, "failed", error.code === "OWNER_BACKEND_NOT_CONFIGURED" ? "firebase-admin-config" : "callback-server");
  }
};
