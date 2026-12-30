const crypto = require("crypto");
const { getAdminServices } = require("../lib/firebase-admin");
const { isOwnerRecord } = require("../lib/owner-security");

function safeEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string" || !left || !right) return false;
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function bearerToken(req) {
  const value = req.headers && req.headers.authorization;
  const match = typeof value === "string" && value.match(/^Bearer\s+(.+)$/i);
  return match ? match[1] : null;
}

module.exports = async function ownerHandler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Only GET and POST are supported." });
  }

  let services;
  try {
    services = getAdminServices();
  } catch (error) {
    console.error("Owner backend configuration error:", error.code || "unknown");
    return res.status(503).json({ configured: false, error: "Owner backend configuration is required." });
  }

  const ownerRef = services.db.doc("system/owner");
  if (req.method === "GET") {
    const snapshot = await ownerRef.get();
    const owner = snapshot.exists ? snapshot.data() : null;
    let isOwner = false;
    const token = bearerToken(req);
    if (token && owner && owner.status === "active") {
      try {
        const decoded = await services.auth.verifyIdToken(token);
        isOwner = isOwnerRecord(owner, decoded);
      } catch {
        isOwner = false;
      }
    }
    return res.status(200).json({
      configured: true,
      setupRequired: !owner || owner.status === "pending",
      isOwner,
      ownerId: owner ? "OWNER" : null
    });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); }
    catch { return res.status(400).json({ error: "Invalid JSON body." }); }
  }
  const expectedKey = process.env.SHABNAM_OWNER_SETUP_KEY;
  const suppliedKey = req.headers["x-owner-setup-key"];
  if (!expectedKey || expectedKey.length < 32 || !safeEqual(String(suppliedKey || ""), expectedKey)) {
    return res.status(403).json({ error: "Owner setup key invalid hai." });
  }
  if (!body || body.action !== "claim-owner") {
    return res.status(400).json({ error: "Unsupported owner action." });
  }
  const token = bearerToken(req);
  if (!token) return res.status(401).json({ error: "Firebase login required." });

  let decoded;
  try {
    decoded = await services.auth.verifyIdToken(token);
  } catch {
    return res.status(401).json({ error: "Firebase login token invalid hai." });
  }

  try {
    await services.db.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(ownerRef);
      if (snapshot.exists) {
        const existing = snapshot.data();
        if (existing.uid !== decoded.uid || existing.status !== "pending") {
          const error = new Error("Owner registration already locked.");
          error.code = "OWNER_ALREADY_CLAIMED";
          throw error;
        }
      } else {
        transaction.create(ownerRef, {
          uid: decoded.uid,
          status: "pending",
          createdAt: services.fieldValue.serverTimestamp()
        });
      }
    });

    const user = await services.auth.getUser(decoded.uid);
    await services.auth.setCustomUserClaims(decoded.uid, {
      ...(user.customClaims || {}),
      owner: true
    });
    await ownerRef.set({
      uid: decoded.uid,
      status: "active",
      activatedAt: services.fieldValue.serverTimestamp()
    }, { merge: true });

    return res.status(200).json({ ok: true, ownerId: "OWNER", message: "First Owner registered and locked." });
  } catch (error) {
    if (error.code === "OWNER_ALREADY_CLAIMED") {
      return res.status(409).json({ error: "First Owner already registered. New registration is locked." });
    }
    console.error("Owner bootstrap failed:", error.code || "unknown");
    return res.status(500).json({ error: "Owner setup complete nahi ho paaya. Configuration check karo." });
  }
};
