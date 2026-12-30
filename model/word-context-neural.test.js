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
  assert.ok(model.vocab.includes("नमस्ते"));
  assert.ok(model.vocab.includes("hello"));
  assert.equal(typeof model.generate("नमस्ते", { maxNewTokens: 5, random: () => 0.2 }), "string");
});

test("word model save/load preserves vocabulary and learned weights", () => {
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
  assert.throws(() => new WordContextNeuralModel(["<BOS>", "<EOS>", "<UNK>", "hi"],
    { "99:0": [0, 0, 0, 0] }), /Invalid word context/);
});
