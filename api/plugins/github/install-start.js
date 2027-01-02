const crypto = require("crypto");
const { verifyOwnerRequest } = require("../../../lib/firebase-admin");
const { signState } = require("../../../lib/github-oauth");
const { appConfig } = require("../../../lib/github-app");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });
  let owner;
  try { owner = await verifyOwnerRequest(req); }
  catch { return res.status(403).json({ error: "Owner authentication required." }); }
  const setup = appConfig();
  if (!setup.ok) return res.status(503).json({ connected: false, setupRequired: true, missing: setup.missing, message: "GitHub App configuration Vercel par abhi complete nahi hai." });
  const nonce = crypto.randomBytes(24).toString("base64url");
  const state = signState({ uid: owner.uid, nonce, exp: Date.now() + 10 * 60 * 1000 });
  const url = "https://github.com/apps/" + encodeURIComponent(process.env.GITHUB_APP_SLUG) + "/installations/new?state=" + encodeURIComponent(state);
  return res.status(200).json({ url });
};
