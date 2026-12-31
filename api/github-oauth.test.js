const test = require("node:test");
const assert = require("node:assert/strict");

test("GitHub OAuth state is signed and rejects tampering or expiry", () => {
  process.env.SHABNAM_PLUGIN_STATE_SECRET = "test-secret-that-is-long-enough-for-hmac";
  const { signState, verifyState } = require("../lib/github-oauth");
  const value = signState({ uid: "owner-1", nonce: "nonce-1", exp: Date.now() + 60000 });
  assert.equal(verifyState(value).uid, "owner-1");
  assert.equal(verifyState(value + "x"), null);
  const expired = signState({ uid: "owner-1", nonce: "nonce-2", exp: Date.now() - 1 });
  assert.equal(verifyState(expired), null);
});

test("GitHub OAuth access token encryption uses authenticated AES-GCM", () => {
  process.env.SHABNAM_PLUGIN_ENCRYPTION_KEY = "a".repeat(64);
  const { encryptToken } = require("../lib/github-oauth");
  const encrypted = encryptToken("test-access-token");
  assert.ok(encrypted.iv);
  assert.ok(encrypted.tag);
  assert.notEqual(encrypted.data, "test-access-token");
});
