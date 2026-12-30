"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { analyzeCorpus } = require("./analyze-corpus");

test("reports corpus size, vocabulary and language coverage", () => {
  const report = analyzeCorpus(["नमस्ते दुनिया", "hello world", "hello"]);
  assert.equal(report.lines, 3);
  assert.equal(report.tokens, 5);
  assert.equal(report.vocabularySize, 4);
  assert.equal(report.hasHindi, true);
  assert.equal(report.hasLatin, true);
  assert.equal(report.averageTokensPerLine, 1.67);
});

test("handles empty corpus and rejects non-array input", () => {
  assert.deepEqual(analyzeCorpus([]), {
    lines: 0, tokens: 0, vocabularySize: 0,
    averageTokensPerLine: 0, duplicateTokenRatio: 0,
    hasHindi: false, hasLatin: false
  });
  assert.throws(() => analyzeCorpus("hello"), /array of lines/);
});
