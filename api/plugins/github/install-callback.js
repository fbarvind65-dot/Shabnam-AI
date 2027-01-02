const { getAdminServices } = require("../../../lib/firebase-admin");
const { verifyState } = require("../../../lib/github-oauth");
const { appConfig, installationToken } = require("../../../lib/github-app");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  if (req.method !== "GET") return res.status(405).end();
  const setup = appConfig();
  if (!setup.ok) return res.redirect(303, "/?plugin=github-app-setup-required");
  const payload = verifyState(req.query.state);
  const installationId = String(req.query.installation_id || "");
  if (!payload || !/^\\d{1,20}$/.test(installationId)) return res.redirect(303, "/?plugin=github-app-install-failed");
  try {
    const services = getAdminServices();
    const ownerSnap = await services.db.doc("system/owner").get();
    const owner = ownerSnap.exists ? ownerSnap.data() : null;
    if (!owner || owner.status !== "active" || owner.uid !== payload.uid) return res.redirect(303, "/?plugin=github-app-install-failed");
    // Validate the installation before saving it. Tokens are short-lived and are never persisted.
    await installationToken(installationId);
    await services.db.doc("users/" + payload.uid + "/integrations/github-app").set({
      provider: "github-app",
      installationId,
      status: "connected",
      access: "read-only",
      connectedAt: services.fieldValue.serverTimestamp()
    });
    return res.redirect(303, "/?plugin=github-app-connected");
  } catch (error) {
    console.error("GitHub App installation callback failed:", error.status || error.name || "unknown");
    return res.redirect(303, "/?plugin=github-app-install-failed");
  }
};
