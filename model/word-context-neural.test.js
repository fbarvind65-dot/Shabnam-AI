"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { WordContextNeuralModel } = require("./word-context-neural");

test("trains a word-context model on Hindi, Hinglish and English", () => {
  const texts = ["नमस्ते दुनिया", "नमस्ते शबनम", "hello world", "hello shabnam", "tum kaise ho?"];
  const model = WordContextNeuralModel.fromTexts(texts);
  const metrics = model.train(texts, { epochs: 4 });
  assert.ok(metrics.steps > 0);
  assert.ok(metrics.learnedContexts > 0);
  assert.ok(metrics.learnedBackoffRows > 0);
  assert.ok(model.vocab.includes("नमस्ते"));
  assert.ok(model.vocab.includes("hello"));
  assert.equal(typeof model.generate("नमस्ते", { maxNewTokens: 5, random: () => 0.2 }), "string");
});

test("uses learned one-word backoff for an unseen two-word context", () => {
  const texts = ["hello world", "hello shabnam", "hello friend"];
  const model = WordContextNeuralModel.fromTexts(texts);
  model.train(texts, { epochs: 8 });
  const distribution = model.nextDistribution("unseen-prefix", "hello");
  const world = distribution[model.index.get("world")];
  const unknown = distribution[model.index.get("<UNK>")];
  assert.ok(world > unknown);
});

test("word model save/load preserves vocabulary, context and backoff weights", () => {
  const model = WordContextNeuralModel.fromTexts(["नमस्ते दुनिया", "hello world"]);
  model.train(["नमस्ते दुनिया", "hello world"], { epochs: 2 });
  const file = path.join(os.tmpdir(), "shabnam-word-model-test.json");
  try {
    model.save(file);
    assert.deepEqual(WordContextNeuralModel.load(file).toJSON(), model.toJSON());
  } finally {
    fs.rmSync(file, { force: true });
  }
});

test("rejects malformed word model weights", () => {
  const vocab = ["<BOS>", "<EOS>", "<UNK>", "hi"];
  assert.throws(() => new WordContextNeuralModel(vocab, { "99:0": [0, 0, 0, 0] }), /Invalid word context/);
  assert.throws(() => new WordContextNeuralModel(vocab, {}, { "99": [0, 0, 0, 0] }), /Invalid word backoff/);
});

test("loads earlier v1 word model files with an empty backoff layer", () => {
  const file = path.join(os.tmpdir(), "shabnam-word-model-v1-test.json");
  const legacy = {
    format: "shabnam-word-context-neural-v1",
    tokenizer: "unicode-word-v1",
    vocab: ["<BOS>", "<EOS>", "<UNK>", "hello"],
    weights: { "0:0": [0, 1, 0, 0] }
  };
  try {
    fs.writeFileSync(file, JSON.stringify(legacy), "utf8");
    const restored = WordContextNeuralModel.load(file);
    assert.ok(restored.nextDistribution("<BOS>", "<BOS>").every(Number.isFinite));
  } finally {
    fs.rmSync(file, { force: true });
  }
});
