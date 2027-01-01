"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { tokenizeWords, buildWordVocabulary, detokenizeWords } = require("./word-tokenizer");

test("keeps Hindi words and combining marks together", () => {
  assert.deepEqual(tokenizeWords("नमस्ते दुनिया"), ["नमस्ते", "दुनिया"]);
});

test("tokenizes Hindi, Hinglish, English and punctuation", () => {
  assert.deepEqual(tokenizeWords("Shabnam, tum kaise ho? नमस्ते!"),
    ["Shabnam", ",", "tum", "kaise", "ho", "?", "नमस्ते", "!"]);
});

test("normalizes Unicode and creates reserved vocabulary tokens", () => {
  const vocab = buildWordVocabulary(["e\u0301lan", "नमस्ते"]);
  assert.ok(vocab.includes("élan"));
  for (const token of ["<BOS>", "<EOS>", "<UNK>"]) assert.ok(vocab.includes(token));
});

test("detokenizes punctuation without unwanted preceding spaces", () => {
  assert.equal(detokenizeWords(["नमस्ते", ",", "दुनिया", "!"]), "नमस्ते, दुनिया!");
});
