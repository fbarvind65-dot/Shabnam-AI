const { verifyOwnerRequest, getAdminServices } = require("../../../lib/firebase-admin");
const { appConfig, installationToken } = require("../../../lib/github-app");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });

  let owner;
  try { owner = await verifyOwnerRequest(req); }
  catch { return res.status(403).json({ error: "Owner authentication required." }); }

  const setup = appConfig();
  if (!setup.ok) {
    return res.status(503).json({
      connected: false,
      setupRequired: true,
      missing: setup.missing,
      message: "GitHub App configuration Vercel par complete nahi hai."
    });
  }

  const installationId = String((req.body && req.body.installationId) || "").trim();
  if (!/^\\d{1,20}$/.test(installationId)) {
    return res.status(400).json({ error: "Valid GitHub installation ID required." });
  }

  try {
    // GitHub issues an installation token only when this installation belongs to this App.
    await installationToken(installationId);
    const services = getAdminServices();
    const ownerSnap = await services.db.doc("system/owner").get();
    const ownerRecord = ownerSnap.exists ? ownerSnap.data() : null;
    if (!ownerRecord || ownerRecord.status !== "active" || ownerRecord.uid !== owner.uid) {
      return res.status(403).json({ error: "Active Shabnam owner verification failed." });
    }

    await services.db.doc("users/" + owner.uid + "/integrations/github-app").set({
      provider: "github-app",
      installationId,
      status: "connected",
      access: "read-only",
      connectedAt: services.fieldValue.serverTimestamp()
    });
    return res.status(200).json({ connected: true, access: "read-only" });
  } catch (error) {
    const status = error.status === 404 ? 404 : 502;
    console.error("GitHub existing installation link failed:", error.status || error.name || "unknown");
    return res.status(status).json({
      connected: false,
      error: "GitHub installation verify nahi hua. Installation ID aur App installation check karo."
    });
  }
};
