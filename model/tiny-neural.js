"use strict";

const fs = require("node:fs");
const { tokenize, buildVocabulary } = require("./tokenizer");

const BOS = "<BOS>";
const EOS = "<EOS>";
const UNK = "<UNK>";

function softmax(logits) {
  const max = Math.max(...logits);
  const exps = logits.map((x) => Math.exp(Math.max(-40, x - max)));
  const sum = exps.reduce((a, b) => a + b, 0) || 1;
  return exps.map((x) => x / sum);
}

class TinyNeuralLanguageModel {
  constructor(vocab, weights) {
    if (!Array.isArray(vocab) || vocab.length < 4) throw new Error("Vocabulary is too small.");
    this.vocab = vocab;
    this.index = new Map(vocab.map((token, i) => [token, i]));
    const n = vocab.length;
    this.weights = weights || Array.from({ length: n }, () => Array(n).fill(0));
    if (this.weights.length !== n || this.weights.some((row) => !Array.isArray(row) || row.length !== n)) {
      throw new Error("Invalid model weight dimensions.");
    }
  }

  static fromTexts(texts) {
    if (!Array.isArray(texts) || !texts.some((x) => String(x).trim())) {
      throw new Error("Training needs at least one non-empty text.");
    }
    return new TinyNeuralLanguageModel(buildVocabulary(texts));
  }

  train(texts, options = {}) {
    const epochs = Math.max(1, Math.min(100, Number(options.epochs) || 12));
    const learningRate = Math.max(0.001, Math.min(1, Number(options.learningRate) || 0.08));
    const sequences = texts.filter((x) => String(x).trim()).map((text) => [
      BOS, ...tokenize(text), EOS
    ]);
    if (!sequences.length) throw new Error("No usable training text.");
    const n = this.vocab.length;
    let loss = 0;
    let steps = 0;

    for (let epoch = 0; epoch < epochs; epoch++) {
      loss = 0;
      steps = 0;
      for (const sequence of sequences) {
        for (let p = 0; p < sequence.length - 1; p++) {
          const from = this.index.get(sequence[p]) ?? this.index.get(UNK);
          const target = this.index.get(sequence[p + 1]) ?? this.index.get(UNK);
          const probs = softmax(this.weights[from]);
          loss -= Math.log(Math.max(probs[target], 1e-12));
          for (let j = 0; j < n; j++) {
            this.weights[from][j] -= learningRate * (probs[j] - (j === target ? 1 : 0));
          }
          steps++;
        }
      }
    }
    return { epochs, steps, averageLoss: Number((loss / Math.max(1, steps)).toFixed(6)), vocabularySize: n };
  }

  nextDistribution(previousToken) {
    const from = this.index.get(previousToken) ?? this.index.get(UNK);
    return softmax(this.weights[from]);
  }

  generate(prompt = "", options = {}) {
    const maxNewTokens = Math.max(1, Math.min(500, Number(options.maxNewTokens) || 120));
    const temperature = Math.max(0.1, Math.min(2, Number(options.temperature) || 0.8));
    const random = typeof options.random === "function" ? options.random : Math.random;
    const chars = tokenize(prompt);
    let previous = chars.length ? chars[chars.length - 1] : BOS;
    let output = "";
    for (let step = 0; step < maxNewTokens; step++) {
      const from = this.index.get(previous) ?? this.index.get(UNK);
      const scaled = this.weights[from].map((x) => x / temperature);
      const probs = softmax(scaled);
      let pick = random(), chosen = this.vocab.length - 1;
      for (let i = 0; i < probs.length; i++) {
        pick -= probs[i];
        if (pick <= 0) { chosen = i; break; }
      }
      const token = this.vocab[chosen];
      if (token === EOS || token === BOS) break;
      output += token;
      previous = token;
    }
    return output;
  }

  toJSON() {
    return { format: "shabnam-tiny-neural-v1", tokenizer: "unicode-character-v1", vocab: this.vocab, weights: this.weights };
  }

  save(filePath) {
    fs.writeFileSync(filePath, JSON.stringify(this.toJSON()), "utf8");
  }

  static load(filePath) {
    const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
    if (data.format !== "shabnam-tiny-neural-v1") throw new Error("Unsupported model format.");
    return new TinyNeuralLanguageModel(data.vocab, data.weights);
  }
}

module.exports = { TinyNeuralLanguageModel, softmax };
