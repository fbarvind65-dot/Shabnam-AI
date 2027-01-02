const crypto = require("crypto");
const { verifyOwnerRequest } = require("../../../lib/firebase-admin");
const { config, signState } = require("../../../lib/github-oauth");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });
  let owner;
  try { owner = await verifyOwnerRequest(req); }
  catch { return res.status(403).json({ error: "Owner authentication required.", message: "Owner authentication required. Shabnam mein Owner account se dobara login karo." }); }
  const setup = config();
  if (!setup.ok) return res.status(503).json({ connected: false, setupRequired: true, message: "GitHub OAuth secrets abhi Vercel par configure nahi hain.", missing: setup.missing });
  const nonce = crypto.randomBytes(24).toString("base64url");
  const state = signState({ uid: owner.uid, nonce, exp: Date.now() + 10 * 60 * 1000 });
  res.setHeader("Set-Cookie", "shabnam_gh_nonce=" + nonce + "; HttpOnly; Secure; SameSite=Lax; Path=/api/plugins/github; Max-Age=600");
  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID,
    redirect_uri: process.env.GITHUB_REDIRECT_URI,
    scope: "repo read:user user:email",
    state,
    allow_signup: "false"
  });
  return res.status(200).json({ url: "https://github.com/login/oauth/authorize?" + params.toString() });
};
