"use strict";

const fs = require("node:fs");
const { tokenizeWords, buildWordVocabulary, detokenizeWords } = require("./word-tokenizer");
const { softmax } = require("./tiny-neural");

const BOS = "<BOS>", EOS = "<EOS>", UNK = "<UNK>";
const keyOf = (a, b) => String(a) + ":" + String(b);

class WordContextNeuralModel {
  constructor(vocab, weights = {}, backoffWeights = {}) {
    if (!Array.isArray(vocab) || vocab.length < 4 ||
        new Set(vocab).size !== vocab.length ||
        ![BOS, EOS, UNK].every((token) => vocab.includes(token))) {
      throw new Error("Invalid word vocabulary.");
    }
    this.vocab = vocab.slice();
    this.index = new Map(vocab.map((token, i) => [token, i]));
    this.weights = Object.create(null);
    this.backoffWeights = Object.create(null);
    for (const [key, row] of Object.entries(weights)) {
      const match = /^(\\d+):(\\d+)$/u.exec(key);
      if (!match || Number(match[1]) >= vocab.length || Number(match[2]) >= vocab.length ||
          !Array.isArray(row) || row.length !== vocab.length || row.some((v) => !Number.isFinite(v))) {
        throw new Error("Invalid word context weights.");
      }
      this.weights[key] = row.slice();
    }
    for (const [key, row] of Object.entries(backoffWeights)) {
      if (!/^\\d+$/u.test(key) || Number(key) >= vocab.length ||
          !Array.isArray(row) || row.length !== vocab.length || row.some((v) => !Number.isFinite(v))) {
        throw new Error("Invalid word backoff weights.");
      }
      this.backoffWeights[key] = row.slice();
    }
  }

  static fromTexts(texts) {
    if (!Array.isArray(texts) || !texts.some((text) => tokenizeWords(text).length)) {
      throw new Error("Training needs non-empty text.");
    }
    return new WordContextNeuralModel(buildWordVocabulary(texts));
  }

  train(texts, options = {}) {
    const epochs = Math.max(1, Math.min(100, Number(options.epochs) || 12));
    const learningRate = Math.max(0.001, Math.min(1, Number(options.learningRate) || 0.05));
    const sequences = texts.map((text) => tokenizeWords(text))
      .filter((tokens) => tokens.length).map((tokens) => [BOS, BOS, ...tokens, EOS]);
    if (!sequences.length) throw new Error("No usable training text.");
    const id = (token) => this.index.get(token) ?? this.index.get(UNK);
    for (const seq of sequences) {
      for (let i = 2; i < seq.length; i++) {
        const a = id(seq[i - 2]), b = id(seq[i - 1]);
        const key = keyOf(a, b);
        if (!this.weights[key]) this.weights[key] = Array(this.vocab.length).fill(0);
        if (!this.backoffWeights[b]) this.backoffWeights[b] = Array(this.vocab.length).fill(0);
      }
    }

    let loss = 0, steps = 0;
    for (let epoch = 0; epoch < epochs; epoch++) {
      loss = 0; steps = 0;
      for (const seq of sequences) {
        for (let i = 2; i < seq.length; i++) {
          const a = id(seq[i - 2]), b = id(seq[i - 1]), target = id(seq[i]);
          const row = this.weights[keyOf(a, b)];
          const backoff = this.backoffWeights[b];
          const probs = softmax(row.map((value, j) => value + backoff[j]));
          loss -= Math.log(Math.max(probs[target], 1e-12));
          for (let j = 0; j < row.length; j++) {
            const gradient = learningRate * (probs[j] - (j === target ? 1 : 0)) * 0.5;
            row[j] -= gradient;
            backoff[j] -= gradient;
          }
          steps++;
        }
      }
    }
    return { epochs, steps, averageLoss: Number((loss / Math.max(1, steps)).toFixed(6)),
      vocabularySize: this.vocab.length, learnedContexts: Object.keys(this.weights).length,
      learnedBackoffRows: Object.keys(this.backoffWeights).length };
  }

  nextDistribution(previousTwo, previousOne) {
    const a = this.index.get(previousTwo) ?? this.index.get(UNK);
    const b = this.index.get(previousOne) ?? this.index.get(UNK);
    const context = this.weights[keyOf(a, b)];
    const backoff = this.backoffWeights[b];
    const base = backoff || Array(this.vocab.length).fill(0);
    return softmax(context ? base.map((value, j) => value + context[j]) : base);
  }

  generate(prompt = "", options = {}) {
    const maxNewTokens = Math.max(1, Math.min(100, Number(options.maxNewTokens) || 30));
    const temperature = Math.max(0.1, Math.min(2, Number(options.temperature) || 0.8));
    const random = typeof options.random === "function" ? options.random : Math.random;
    const promptTokens = tokenizeWords(prompt);
    let a = promptTokens.length > 1 ? promptTokens[promptTokens.length - 2] : BOS;
    let b = promptTokens.length ? promptTokens[promptTokens.length - 1] : BOS;
    const generated = [];
    for (let step = 0; step < maxNewTokens; step++) {
      const probs = this.nextDistribution(a, b);
      const scaled = softmax(probs.map((p) => Math.log(Math.max(p, 1e-12)) / temperature));
      let pick = random(), selected = scaled.length - 1;
      for (let i = 0; i < scaled.length; i++) {
        pick -= scaled[i];
        if (pick <= 0) { selected = i; break; }
      }
      const token = this.vocab[selected];
      if (token === EOS || token === BOS) break;
      generated.push(token); a = b; b = token;
    }
    return detokenizeWords(generated);
  }

  toJSON() {
    return { format: "shabnam-word-context-neural-v2", tokenizer: "unicode-word-v1",
      vocab: this.vocab, weights: this.weights, backoffWeights: this.backoffWeights };
  }

  save(path) { fs.writeFileSync(path, JSON.stringify(this.toJSON()), "utf8"); }

  static load(path) {
    const data = JSON.parse(fs.readFileSync(path, "utf8"));
    if (data.format !== "shabnam-word-context-neural-v1" &&
        data.format !== "shabnam-word-context-neural-v2") {
      throw new Error("Unsupported word model format.");
    }
    return new WordContextNeuralModel(data.vocab, data.weights, data.backoffWeights || {});
  }
}

module.exports = { WordContextNeuralModel };
