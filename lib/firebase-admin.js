const admin = require("firebase-admin");

function getAdminServices() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) {
    const error = new Error("Firebase Admin service account is not configured.");
    error.code = "OWNER_BACKEND_NOT_CONFIGURED";
    throw error;
  }
  let serviceAccount;
  try {
    serviceAccount = JSON.parse(raw);
  } catch {
    const error = new Error("FIREBASE_SERVICE_ACCOUNT_JSON must contain valid JSON.");
    error.code = "OWNER_BACKEND_NOT_CONFIGURED";
    throw error;
  }
  const app = admin.apps.length
    ? admin.app()
    : admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  return {
    auth: admin.auth(app),
    db: admin.firestore(app),
    fieldValue: admin.firestore.FieldValue
  };
}

async function verifyOwnerRequest(req) {
  const authorization = req.headers && req.headers.authorization;
  const match = typeof authorization === "string" && authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) throw new Error("Missing Firebase ID token.");
  const services = getAdminServices();
  const decoded = await services.auth.verifyIdToken(match[1]);
  const ownerSnapshot = await services.db.doc("system/owner").get();
  const owner = ownerSnapshot.exists ? ownerSnapshot.data() : null;
  if (!owner || owner.status !== "active" || owner.uid !== decoded.uid || decoded.owner !== true) {
    throw new Error("Owner permission denied.");
  }
  return decoded;
}

module.exports = { getAdminServices, verifyOwnerRequest };
