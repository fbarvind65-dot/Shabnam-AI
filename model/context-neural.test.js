"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { ContextNeuralLanguageModel } = require("./context-neural");

test("context model learns two-character context and reports metrics", () => {
  const texts = ["नमस्ते दुनिया", "नमस्ते शबनम", "hello world", "hello shabnam"];
  const model = ContextNeuralLanguageModel.fromTexts(texts);
  const before = JSON.stringify(model.bigramWeights);
  const metrics = model.train(texts, { epochs: 3 });
  assert.notEqual(JSON.stringify(model.bigramWeights), before);
  assert.ok(metrics.learnedContexts > 0);
  assert.ok(metrics.steps > 0);
  assert.equal(typeof model.generate("नम", { maxNewTokens: 12, random: () => 0.4 }), "string");
});

test("context model saves and loads without losing learned weights", () => {
  const model = ContextNeuralLanguageModel.fromTexts(["नमस्ते"]);
  model.train(["नमस्ते"], { epochs: 2 });
  const restored = new ContextNeuralLanguageModel(model.toJSON().vocab,
    model.toJSON().bigramWeights, model.toJSON().contextWeights);
  assert.deepEqual(restored.toJSON(), model.toJSON());
});

test("context model rejects empty training data and malformed weights", () => {
  assert.throws(() => ContextNeuralLanguageModel.fromTexts([" "]), /at least one/);
  assert.throws(() => new ContextNeuralLanguageModel(["<BOS>", "<EOS>", "<UNK>", "a"], [[0]]), /dimensions/);
});
