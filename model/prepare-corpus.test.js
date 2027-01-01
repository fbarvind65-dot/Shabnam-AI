"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { prepareCorpus } = require("./prepare-corpus");

test("normalizes, removes blanks and duplicates, and splits all examples", () => {
  const result = prepareCorpus([" नमस्ते   दुनिया ", "HELLO", "hello", "", "शबनम"]);
  assert.equal(result.total, 3);
  assert.equal(result.training.length, 2);
  assert.equal(result.validation.length, 1);
  assert.ok(result.training.includes("नमस्ते दुनिया"));
  assert.ok(result.training.includes("HELLO") || result.validation.includes("HELLO"));
  assert.ok(!result.training.some((line) => result.validation.includes(line)));
});

test("uses a reproducible seeded shuffle and keeps train/validation disjoint", () => {
  const corpus = Array.from({ length: 20 }, (_, index) => `example ${index}`);
  const first = prepareCorpus(corpus, { seed: 1234, validationRatio: 0.25 });
  const second = prepareCorpus(corpus, { seed: 1234, validationRatio: 0.25 });
  assert.deepEqual(first, second);
  assert.equal(first.validation.length, 5);
  assert.equal(first.training.length, 15);
  assert.equal(new Set([...first.training, ...first.validation]).size, 20);
});

test("different seeds can produce different holdout sets", () => {
  const corpus = Array.from({ length: 30 }, (_, index) => `row ${index}`);
  const first = prepareCorpus(corpus, { seed: 1 });
  const second = prepareCorpus(corpus, { seed: 2 });
  assert.notDeepEqual(first.validation, second.validation);
});

test("rejects invalid ratios, seeds, and too-small corpora", () => {
  assert.throws(() => prepareCorpus(["one"], { validationRatio: 0.2 }), /two unique/);
  assert.throws(() => prepareCorpus(["one", "two"], { validationRatio: 0.8 }), /validationRatio/);
  assert.throws(() => prepareCorpus(["one", "two"], { seed: Number.NaN }), /seed/);
});
