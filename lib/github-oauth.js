const crypto = require("crypto");

function config() {
  const names = ["GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET", "GITHUB_REDIRECT_URI", "SHABNAM_PLUGIN_STATE_SECRET", "SHABNAM_PLUGIN_ENCRYPTION_KEY"];
  const missing = names.filter((name) => !process.env[name]);
  if (missing.length) return { ok: false, missing };
  if (!/^https:\/\//i.test(process.env.GITHUB_REDIRECT_URI)) return { ok: false, missing: ["GITHUB_REDIRECT_URI must be HTTPS"] };
  if (!/^[a-f0-9]{64}$/i.test(process.env.SHABNAM_PLUGIN_ENCRYPTION_KEY)) return { ok: false, missing: ["SHABNAM_PLUGIN_ENCRYPTION_KEY must be 64 hex characters"] };
  if (process.env.SHABNAM_PLUGIN_STATE_SECRET.length < 32) return { ok: false, missing: ["SHABNAM_PLUGIN_STATE_SECRET must be at least 32 characters"] };
  return { ok: true };
}
function signState(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", process.env.SHABNAM_PLUGIN_STATE_SECRET).update(body).digest("base64url");
  return body + "." + signature;
}
function verifyState(value) {
  if (typeof value !== "string") return null;
  const [body, signature, extra] = value.split(".");
  if (!body || !signature || extra) return null;
  const expected = crypto.createHmac("sha256", process.env.SHABNAM_PLUGIN_STATE_SECRET).update(body).digest();
  let actual;
  try { actual = Buffer.from(signature, "base64url"); } catch { return null; }
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload.uid || !payload.nonce || !Number.isFinite(payload.exp) || payload.exp < Date.now()) return null;
    return payload;
  } catch { return null; }
}
function encryptToken(token) {
  const key = Buffer.from(process.env.SHABNAM_PLUGIN_ENCRYPTION_KEY, "hex");
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return { iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), data: encrypted.toString("base64") };
}
function decryptToken(value) {
  if (!value || typeof value.iv !== "string" || typeof value.tag !== "string" || typeof value.data !== "string") throw new Error("GitHub token record is invalid.");
  const key = Buffer.from(process.env.SHABNAM_PLUGIN_ENCRYPTION_KEY, "hex");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(value.iv, "base64"));
  decipher.setAuthTag(Buffer.from(value.tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(value.data, "base64")), decipher.final()]).toString("utf8");
}
module.exports = { config, signState, verifyState, encryptToken, decryptToken };
