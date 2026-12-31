const { verifyOwnerRequest, getAdminServices } = require("../../../lib/firebase-admin");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed." });
  try {
    const owner = await verifyOwnerRequest(req);
    const snapshot = await getAdminServices().db.doc("users/" + owner.uid + "/integrations/github").get();
    if (!snapshot.exists || snapshot.data().status !== "connected") return res.status(200).json({ connected: false });
    const data = snapshot.data();
    return res.status(200).json({ connected: true, login: data.login || "GitHub account" });
  } catch {
    return res.status(403).json({ error: "Owner authentication required." });
  }
};
