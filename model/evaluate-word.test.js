"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { WordContextNeuralModel } = require("./word-context-neural");
const { evaluateWordModel } = require("./evaluate-word");

test("evaluates held-out Hindi and English word tokens", () => {
  const training = ["नमस्ते दुनिया", "hello world", "नमस्ते शबनम", "hello shabnam"];
  const model = WordContextNeuralModel.fromTexts(training);
  model.train(training, { epochs: 8 });
  const result = evaluateWordModel(model, ["नमस्ते मित्र", "hello friend"]);
  assert.ok(result.tokens > 0);
  assert.ok(Number.isFinite(result.averageLoss));
  assert.ok(Number.isFinite(result.perplexity));
  assert.ok(result.perplexity >= 1);
});

test("rejects empty evaluation input", () => {
  const model = WordContextNeuralModel.fromTexts(["hello world"]);
  model.train(["hello world"]);
  assert.throws(() => evaluateWordModel(model, [" ", ""]), /non-empty/);
});
