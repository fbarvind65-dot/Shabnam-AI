const test = require("node:test");
const assert = require("node:assert/strict");
const { isOwnerRecord } = require("../lib/owner-security");

// Exercise the real API handlers with an in-memory Firebase Admin adapter.
const originalSetupKey = process.env.SHABNAM_OWNER_SETUP_KEY;
process.env.SHABNAM_OWNER_SETUP_KEY = "test-only-owner-setup-key-0123456789";

let ownerRecord = null;
const claims = new Map();
const tokens = {
  "owner-token": { uid: "owner-uid", owner: true },
  "other-token": { uid: "other-uid" }
};

const ownerRef = {
  async get() {
    return { exists: Boolean(ownerRecord), data: () => ownerRecord };
  },
  async set(value, options) {
    ownerRecord = options && options.merge ? { ...(ownerRecord || {}), ...value } : value;
  }
};

const services = {
  auth: {
    async verifyIdToken(token) {
      if (!tokens[token]) throw new Error("invalid token");
      return tokens[token];
    },
    async getUser(uid) {
      return { uid, customClaims: claims.get(uid) || {} };
    },
    async setCustomUserClaims(uid, value) {
      claims.set(uid, value);
    }
  },
  db: {
    doc(path) {
      assert.equal(path, "system/owner");
      return ownerRef;
    },
    async runTransaction(callback) {
      return callback({
        async get() {
          return { exists: Boolean(ownerRecord), data: () => ownerRecord };
        },
        create(ref, value) {
          assert.equal(ref, ownerRef);
          if (ownerRecord) throw new Error("already exists");
          ownerRecord = value;
        }
      });
    }
  },
  fieldValue: { serverTimestamp: () => "TEST_TIMESTAMP" }
};

const firebaseAdminPath = require.resolve("../lib/firebase-admin");
require.cache[firebaseAdminPath] = {
  id: firebaseAdminPath,
  filename: firebaseAdminPath,
  loaded: true,
  exports: {
    getAdminServices: () => services,
    verifyOwnerRequest: async (req) => {
      const match = String(req.headers.authorization || "").match(/^Bearer\s+(.+)$/i);
      if (!match) throw new Error("missing token");
      const decoded = await services.auth.verifyIdToken(match[1]);
      if (!isOwnerRecord(ownerRecord, decoded)) throw new Error("not owner");
      return decoded;
    }
  }
};

const ownerHandler = require("../api/owner");
const chatHandler = require("../api/chat");

function response() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; }
  };
}

test("Owner API locks first registration and chat API rejects non-owners", async (t) => {
  await t.test("first-owner status starts unclaimed", async () => {
    const res = response();
    await ownerHandler({ method: "GET", headers: {} }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.configured, true);
    assert.equal(res.body.setupRequired, true);
    assert.equal(res.body.isOwner, false);
  });

  await t.test("wrong setup key cannot claim Owner", async () => {
    const res = response();
    await ownerHandler({
      method: "POST",
      headers: { "x-owner-setup-key": "wrong", authorization: "Bearer owner-token" },
      body: { action: "claim-owner" }
    }, res);
    assert.equal(res.statusCode, 403);
    assert.equal(ownerRecord, null);
  });

  await t.test("valid setup key without Firebase login cannot claim Owner", async () => {
    const res = response();
    await ownerHandler({
      method: "POST",
      headers: { "x-owner-setup-key": process.env.SHABNAM_OWNER_SETUP_KEY },
      body: { action: "claim-owner" }
    }, res);
    assert.equal(res.statusCode, 401);
    assert.equal(ownerRecord, null);
  });

  await t.test("first valid account becomes the only active Owner", async () => {
    const res = response();
    await ownerHandler({
      method: "POST",
      headers: {
        "x-owner-setup-key": process.env.SHABNAM_OWNER_SETUP_KEY,
        authorization: "Bearer owner-token"
      },
      body: { action: "claim-owner" }
    }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(ownerRecord.uid, "owner-uid");
    assert.equal(ownerRecord.status, "active");
    assert.equal(claims.get("owner-uid").owner, true);
  });

  await t.test("second account cannot register as Owner", async () => {
    const res = response();
    await ownerHandler({
      method: "POST",
      headers: {
        "x-owner-setup-key": process.env.SHABNAM_OWNER_SETUP_KEY,
        authorization: "Bearer other-token"
      },
      body: { action: "claim-owner" }
    }, res);
    assert.equal(res.statusCode, 409);
    assert.equal(ownerRecord.uid, "owner-uid");
  });

  await t.test("Owner status requires the authenticated Owner token", async () => {
    const ownerRes = response();
    await ownerHandler({ method: "GET", headers: { authorization: "Bearer owner-token" } }, ownerRes);
    assert.equal(ownerRes.body.isOwner, true);

    const loggedOutRes = response();
    await ownerHandler({ method: "GET", headers: {} }, loggedOutRes);
    assert.equal(loggedOutRes.body.isOwner, false);
  });

  await t.test("chat API rejects missing and non-owner authentication", async () => {
    for (const headers of [{}, { authorization: "Bearer other-token" }]) {
      const res = response();
      await chatHandler({
        method: "POST",
        headers,
        body: { messages: [{ role: "user", content: "Namaste" }] }
      }, res);
      assert.equal(res.statusCode, 401);
    }
  });

  await t.test("chat API rejects malformed and invalid bearer tokens", async () => {
    for (const authorization of ["Bearer", "Basic owner-token", "Bearer invalid-token"]) {
      const res = response();
      await chatHandler({
        method: "POST",
        headers: { authorization },
        body: { messages: [{ role: "user", content: "Namaste" }] }
      }, res);
      assert.equal(res.statusCode, 401);
    }
  });

  await t.test("chat API accepts the authenticated Owner", async () => {
    const res = response();
    await chatHandler({
      method: "POST",
      headers: { authorization: "Bearer owner-token" },
      body: { messages: [{ role: "user", content: "Namaste" }] }
    }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(typeof res.body.reply, "string");
  });
});

test.after(() => {
  if (originalSetupKey === undefined) delete process.env.SHABNAM_OWNER_SETUP_KEY;
  else process.env.SHABNAM_OWNER_SETUP_KEY = originalSetupKey;
});
