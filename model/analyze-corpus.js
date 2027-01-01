"use strict";

const fs = require("node:fs");
const { tokenizeWords } = require("./word-tokenizer");

function analyzeCorpus(lines) {
  if (!Array.isArray(lines)) throw new Error("Corpus must be an array of lines.");
  const normalized = lines.map((line) => String(line).normalize("NFC").trim()).filter(Boolean);
  const tokens = normalized.flatMap(tokenizeWords);
  const unique = new Set(tokens);
  return {
    lines: normalized.length,
    tokens: tokens.length,
    vocabularySize: unique.size,
    averageTokensPerLine: normalized.length
      ? Number((tokens.length / normalized.length).toFixed(2)) : 0,
    duplicateTokenRatio: tokens.length
      ? Number((1 - unique.size / tokens.length).toFixed(4)) : 0,
    hasHindi: tokens.some((token) => /\p{Script=Devanagari}/u.test(token)),
    hasLatin: tokens.some((token) => /\p{Script=Latin}/u.test(token))
  };
}

if (require.main === module) {
  const file = process.argv[2];
  if (!file) {
    process.stderr.write("Usage: node model/analyze-corpus.js <corpus.txt>\n");
    process.exitCode = 1;
  } else {
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/u);
    process.stdout.write(JSON.stringify(analyzeCorpus(lines), null, 2) + "\n");
  }
}

module.exports = { analyzeCorpus };
