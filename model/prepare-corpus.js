"use strict";

// Deterministic corpus preparation: normalize Unicode, remove blank/duplicate
// lines, and split complete examples so evaluation does not reuse train rows.
function prepareCorpus(lines, options = {}) {
  if (!Array.isArray(lines)) throw new Error("Corpus must be an array of lines.");
  const validationRatio = Number(options.validationRatio ?? 0.2);
  if (!(validationRatio > 0 && validationRatio < 0.5)) {
    throw new Error("validationRatio must be greater than 0 and less than 0.5.");
  }
  const unique = [];
  const seen = new Set();
  for (const raw of lines) {
    const line = String(raw ?? "").normalize("NFC").trim().replace(/\\s+/gu, " ");
    const key = line.toLocaleLowerCase();
    if (!line || seen.has(key)) continue;
    seen.add(key);
    unique.push(line);
  }
  if (unique.length < 2) throw new Error("At least two unique examples are required.");
  const validationCount = Math.max(1, Math.min(unique.length - 1,
    Math.floor(unique.length * validationRatio)));
  const validation = unique.slice(-validationCount);
  const training = unique.slice(0, -validationCount);
  return { training, validation, total: unique.length };
}

module.exports = { prepareCorpus };
