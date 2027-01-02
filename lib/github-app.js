const crypto = require("crypto");

function appConfig() {
  const names = ["GITHUB_APP_ID", "GITHUB_APP_SLUG", "GITHUB_APP_PRIVATE_KEY"];
  const missing = names.filter((name) => !process.env[name]);
  return missing.length ? { ok: false, missing } : { ok: true };
}
function privateKey() {
  return process.env.GITHUB_APP_PRIVATE_KEY.replace(/\\n/g, "\n");
}
function appJwt() {
  const now = Math.floor(Date.now() / 1000);
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const header = encode({ alg: "RS256", typ: "JWT" });
  const payload = encode({ iat: now - 30, exp: now + 8 * 60, iss: process.env.GITHUB_APP_ID });
  const unsigned = header + "." + payload;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  return unsigned + "." + signer.sign(privateKey(), "base64url");
}
async function installationToken(installationId) {
  const response = await fetch("https://api.github.com/app/installations/" + encodeURIComponent(String(installationId)) + "/access_tokens", {
    method: "POST",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + appJwt(),
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json"
    },
    body: "{}"
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.token) {
    const error = new Error("GitHub App installation token could not be created.");
    error.status = response.status || 502;
    throw error;
  }
  return data.token;
}
module.exports = { appConfig, installationToken };
