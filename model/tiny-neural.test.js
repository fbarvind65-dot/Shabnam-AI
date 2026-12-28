"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { tokenize, buildVocabulary } = require("./tokenizer");
const { TinyNeuralLanguageModel, softmax } = require("./tiny-neural");

test("tokenizer preserves Hindi and English Unicode characters", () => {
  assert.deepEqual(tokenize("नमस्ते Hi"), Array.from("नमस्ते Hi"));
  assert.ok(buildVocabulary(["नमस्ते"]).includes("न"));
});

test("softmax returns probabilities that sum to one", () => {
  const values = softmax([1, 2, 3]);
  assert.ok(Math.abs(values.reduce((a, b) => a + b, 0) - 1) < 1e-10);
});

test("training updates model weights and produces valid output", () => {
  const model = TinyNeuralLanguageModel.fromTexts(["ab", "ac"]);
  const before = JSON.stringify(model.weights);
  const metrics = model.train(["ab", "ac"], { epochs: 4, learningRate: 0.1 });
  assert.notEqual(JSON.stringify(model.weights), before);
  assert.equal(metrics.epochs, 4);
  assert.ok(metrics.steps > 0);
  const generated = model.generate("a", { maxNewTokens: 8, random: () => 0.2 });
  assert.equal(typeof generated, "string");
});

test("model can be serialized and reconstructed", () => {
  const model = TinyNeuralLanguageModel.fromTexts(["नमस्ते"]);
  model.train(["नमस्ते"], { epochs: 2 });
  const restored = new TinyNeuralLanguageModel(model.toJSON().vocab, model.toJSON().weights);
  assert.deepEqual(restored.vocab, model.vocab);
  assert.deepEqual(restored.weights, model.weights);
});

test("empty training input is rejected", () => {
  assert.throws(() => TinyNeuralLanguageModel.fromTexts([]), /at least one/);
});
