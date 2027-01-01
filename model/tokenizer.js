"use strict";

// Unicode character tokenizer: a deliberately small first tokenizer for Hindi,
// Hinglish and English. It preserves Devanagari characters and punctuation.
function tokenize(text) {
  return Array.from(String(text || "").normalize("NFC"));
}

function buildVocabulary(texts) {
  const chars = new Set(["<BOS>", "<EOS>", "<UNK>"]);
  for (const text of texts) for (const ch of tokenize(text)) chars.add(ch);
  return Array.from(chars);
}

module.exports = { tokenize, buildVocabulary };
