"use strict";

// Unicode word tokenizer for Hindi, Hinglish and English.
// Letters + combining marks stay together; punctuation is preserved as tokens.
function tokenizeWords(text) {
  return String(text ?? "").normalize("NFC").match(/[\p{L}\p{M}\p{N}]+|[^\s]/gu) || [];
}

function buildWordVocabulary(texts) {
  const tokens = new Set(["<BOS>", "<EOS>", "<UNK>"]);
  for (const text of texts) for (const token of tokenizeWords(text)) tokens.add(token);
  return Array.from(tokens);
}

function detokenizeWords(tokens) {
  let output = "";
  for (const token of tokens) {
    if (/^[.,!?;:%)\]}।॥]$/u.test(token)) output = output.trimEnd() + token;
    else if (/^[(\[{]$/u.test(token)) output += (output ? " " : "") + token;
    else output += (output ? " " : "") + token;
  }
  return output;
}

module.exports = { tokenizeWords, buildWordVocabulary, detokenizeWords };
