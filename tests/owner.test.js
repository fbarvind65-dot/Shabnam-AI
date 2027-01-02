const test = require("node:test");
const assert = require("node:assert/strict");
const { isOwnerRecord } = require("../lib/owner-security");

test("accepts only the active owner UID with owner claim", () => {
  const owner = { uid: "uid-1", status: "active" };
  assert.equal(isOwnerRecord(owner, { uid: "uid-1", owner: true }), true);
});
test("rejects another account even if it has an owner claim", () => {
  assert.equal(isOwnerRecord({ uid: "uid-1", status: "active" }, { uid: "uid-2", owner: true }), false);
});
test("rejects owner record until activation is complete", () => {
  assert.equal(isOwnerRecord({ uid: "uid-1", status: "pending" }, { uid: "uid-1", owner: true }), false);
});
test("rejects a matching UID without the server owner claim", () => {
  assert.equal(isOwnerRecord({ uid: "uid-1", status: "active" }, { uid: "uid-1" }), false);
});
