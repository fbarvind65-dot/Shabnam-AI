"use strict";

const { tokenizeWords } = require("./word-tokenizer");
const BOS = "<BOS>", EOS = "<EOS>", UNK = "<UNK>";

function evaluateWordModel(model, texts) {
  if (!model || typeof model.nextDistribution !== "function" || !(model.index instanceof Map)) {
    throw new Error("A compatible trained word model is required.");
  }
  if (!Array.isArray(texts)) throw new Error("Evaluation texts must be an array.");
  let totalLoss = 0, tokenCount = 0;
  const id = (token) => model.index.get(token) ?? model.index.get(UNK);
  for (const text of texts) {
    const tokens = tokenizeWords(text);
    if (!tokens.length) continue;
    const seq = [BOS, BOS, ...tokens, EOS];
    for (let p = 2; p < seq.length; p++) {
      const probs = model.nextDistribution(seq[p - 2], seq[p - 1]);
      const target = id(seq[p]);
      totalLoss -= Math.log(Math.max(probs[target], 1e-12));
      tokenCount++;
    }
  }
  if (!tokenCount) throw new Error("Evaluation needs non-empty text.");
  const averageLoss = totalLoss / tokenCount;
  return { tokens: tokenCount, averageLoss: Number(averageLoss.toFixed(6)),
    perplexity: Number(Math.exp(Math.min(averageLoss, 50)).toFixed(6)) };
}

module.exports = { evaluateWordModel };
