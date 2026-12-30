"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { prepareCorpus } = require("./prepare-corpus");

test("normalizes, removes blanks and duplicates, then splits deterministically", () => {
  const result = prepareCorpus([" नमस्ते   दुनिया ", "HELLO", "hello", "", "शबनम"]);
  assert.deepEqual(result.training, ["नमस्ते दुनिया", "HELLO"]);
  assert.deepEqual(result.validation, ["शबनम"]);
  assert.equal(result.total, 3);
});

test("rejects invalid ratios and too-small corpora", () => {
  assert.throws(() => prepareCorpus(["one"], { validationRatio: 0.2 }), /two unique/);
  assert.throws(() => prepareCorpus(["one", "two"], { validationRatio: 0.8 }), /validationRatio/);
});
