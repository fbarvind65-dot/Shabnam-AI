"use strict";

const fs = require("node:fs");
const { tokenize, buildVocabulary } = require("./tokenizer");
const { softmax } = require("./tiny-neural");

const BOS = "<BOS>";
const EOS = "<EOS>";
const UNK = "<UNK>";

function pairKey(a, b) { return String(a) + ":" + String(b); }

class ContextNeuralLanguageModel {
  constructor(vocab, bigramWeights, contextWeights = {}) {
    if (!Array.isArray(vocab) || vocab.length < 4) throw new Error("Vocabulary is too small.");
    if (new Set(vocab).size !== vocab.length || ![BOS, EOS, UNK].every((token) => vocab.includes(token))) {
      throw new Error("Vocabulary must contain unique tokens and all reserved tokens.");
    }
    this.vocab = vocab.slice();
    this.index = new Map(vocab.map((token, i) => [token, i]));
    const n = vocab.length;
    this.bigramWeights = bigramWeights || Array.from({ length: n }, () => Array(n).fill(0));
    if (this.bigramWeights.length !== n || this.bigramWeights.some((row) =>
      !Array.isArray(row) || row.length !== n || row.some((x) => !Number.isFinite(x)))) {
      throw new Error("Invalid bigram weight dimensions or values.");
    }
    this.contextWeights = Object.create(null);
    for (const [key, row] of Object.entries(contextWeights)) {
      if (!/^\d+:\d+$/u.test(key) || !Array.isArray(row) || row.length !== n ||
          row.some((x) => !Number.isFinite(x))) {
        throw new Error("Invalid context weight row.");
      }
      const [a, b] = key.split(":").map(Number);
      if (a < 0 || b < 0 || a >= n || b >= n) throw new Error("Context key is outside vocabulary.");
      this.contextWeights[key] = row.slice();
    }
  }

  static fromTexts(texts) {
    if (!Array.isArray(texts) || !texts.some((x) => String(x).trim())) {
      throw new Error("Training needs at least one non-empty text.");
    }
    return new ContextNeuralLanguageModel(buildVocabulary(texts));
  }

  train(texts, options = {}) {
    const epochs = Math.max(1, Math.min(100, Number(options.epochs) || 12));
    const learningRate = Math.max(0.001, Math.min(1, Number(options.learningRate) || 0.06));
    const sequences = texts.filter((x) => String(x).trim()).map((x) => [BOS, BOS, ...tokenize(x), EOS]);
    if (!sequences.length) throw new Error("No usable training text.");
    const n = this.vocab.length;
    const id = (token) => this.index.get(token) ?? this.index.get(UNK);

    for (const seq of sequences) {
      for (let p = 2; p < seq.length; p++) {
        const key = pairKey(id(seq[p - 2]), id(seq[p - 1]));
        if (!this.contextWeights[key]) this.contextWeights[key] = Array(n).fill(0);
      }
    }

    let loss = 0, steps = 0;
    for (let epoch = 0; epoch < epochs; epoch++) {
      loss = 0; steps = 0;
      for (const seq of sequences) {
        for (let p = 2; p < seq.length; p++) {
          const a = id(seq[p - 2]), b = id(seq[p - 1]), target = id(seq[p]);
          const key = pairKey(a, b);
          const contextRow = this.contextWeights[key];
          const bigramRow = this.bigramWeights[b];
          const probs = softmax(contextRow.map((v, j) => v + bigramRow[j]));
          loss -= Math.log(Math.max(probs[target], 1e-12));
          for (let j = 0; j < n; j++) {
            const grad = learningRate * (probs[j] - (j === target ? 1 : 0)) * 0.5;
            contextRow[j] -= grad;
            bigramRow[j] -= grad;
          }
          steps++;
        }
      }
    }
    return { epochs, steps, averageLoss: Number((loss / Math.max(1, steps)).toFixed(6)),
      vocabularySize: n, learnedContexts: Object.keys(this.contextWeights).length };
  }

  nextDistribution(previousTwo, previousOne) {
    const a = this.index.get(previousTwo) ?? this.index.get(UNK);
    const b = this.index.get(previousOne) ?? this.index.get(UNK);
    const base = this.bigramWeights[b];
    const learned = this.contextWeights[pairKey(a, b)];
    return softmax(learned ? base.map((v, j) => v + learned[j]) : base);
  }

  generate(prompt = "", options = {}) {
    const maxNewTokens = Math.max(1, Math.min(500, Number(options.maxNewTokens) || 120));
    const temperature = Math.max(0.1, Math.min(2, Number(options.temperature) || 0.8));
    const random = typeof options.random === "function" ? options.random : Math.random;
    const chars = tokenize(prompt);
    let previousTwo = chars.length > 1 ? chars[chars.length - 2] : BOS;
    let previousOne = chars.length ? chars[chars.length - 1] : BOS;
    let output = "";
    for (let step = 0; step < maxNewTokens; step++) {
      const probs = this.nextDistribution(previousTwo, previousOne);
      const scaled = probs.map((p) => Math.log(Math.max(p, 1e-12)) / temperature);
      const adjusted = softmax(scaled);
      let pick = random(), chosen = adjusted.length - 1;
      for (let i = 0; i < adjusted.length; i++) {
        pick -= adjusted[i];
        if (pick <= 0) { chosen = i; break; }
      }
      const token = this.vocab[chosen];
      if (token === EOS || token === BOS) break;
      output += token;
      previousTwo = previousOne;
      previousOne = token;
    }
    return output;
  }

  toJSON() {
    return { format: "shabnam-context-neural-v1", tokenizer: "unicode-character-v1",
      vocab: this.vocab, bigramWeights: this.bigramWeights, contextWeights: this.contextWeights };
  }

  save(filePath) { fs.writeFileSync(filePath, JSON.stringify(this.toJSON()), "utf8"); }

  static load(filePath) {
    const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
    if (data.format !== "shabnam-context-neural-v1") throw new Error("Unsupported context model format.");
    return new ContextNeuralLanguageModel(data.vocab, data.bigramWeights, data.contextWeights);
  }
}

module.exports = { ContextNeuralLanguageModel };
