"use strict";

// Stable seeded shuffle keeps train/validation membership reproducible while
// reducing the bias caused by always holding out the final corpus lines.
function seededRandom(seed) {
  let state = Number(seed) >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14) >>> 0) >>> 0) / 4294967296;
  };
}

function prepareCorpus(lines, options = {}) {
  if (!Array.isArray(lines)) throw new Error("Corpus must be an array of lines.");
  const validationRatio = Number(options.validationRatio ?? 0.2);
  if (!(validationRatio > 0 && validationRatio < 0.5)) {
    throw new Error("validationRatio must be greater than 0 and less than 0.5.");
  }
  const seed = options.seed ?? 42;
  if (!Number.isFinite(Number(seed))) throw new Error("seed must be a finite number.");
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

  const random = seededRandom(seed);
  for (let index = unique.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [unique[index], unique[swapIndex]] = [unique[swapIndex], unique[index]];
  }

  const validationCount = Math.max(1, Math.min(unique.length - 1,
    Math.floor(unique.length * validationRatio)));
  const validation = unique.slice(0, validationCount);
  const training = unique.slice(validationCount);
  return { training, validation, total: unique.length, seed: Number(seed) };
}

module.exports = { prepareCorpus };
