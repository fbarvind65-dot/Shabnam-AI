"use strict";

const { tokenize } = require("./tokenizer");
const BOS = "<BOS>";
const EOS = "<EOS>";
const UNK = "<UNK>";

function evaluate(model, texts) {
  if (!model || typeof model.nextDistribution !== "function") {
    throw new Error("A compatible trained model is required.");
  }
  if (!Array.isArray(texts)) throw new Error("Evaluation texts must be an array.");
  let totalLoss = 0;
  let tokenCount = 0;
  const id = (token) => model.index.get(token) ?? model.index.get(UNK);

  for (const text of texts) {
    if (!String(text).trim()) continue;
    const seq = [BOS, BOS, ...tokenize(text), EOS];
    for (let p = 2; p < seq.length; p++) {
      const probs = model.nextDistribution(seq[p - 2], seq[p - 1]);
      const target = id(seq[p]);
      totalLoss -= Math.log(Math.max(probs[target], 1e-12));
      tokenCount++;
    }
  }
  if (!tokenCount) throw new Error("Evaluation needs non-empty text.");
  const averageLoss = totalLoss / tokenCount;
  return {
    tokens: tokenCount,
    averageLoss: Number(averageLoss.toFixed(6)),
    perplexity: Number(Math.exp(Math.min(averageLoss, 50)).toFixed(6))
  };
}

module.exports = { evaluate };
