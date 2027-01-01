"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { ContextNeuralLanguageModel } = require("./context-neural");
const { evaluate } = require("./evaluate");

test("evaluation reports finite loss and perplexity", () => {
  const texts = ["नमस्ते शबनम", "hello shabnam"];
  const model = ContextNeuralLanguageModel.fromTexts(texts);
  const before = evaluate(model, texts);
  model.train(texts, { epochs: 12, learningRate: 0.08 });
  const after = evaluate(model, texts);
  assert.ok(Number.isFinite(after.averageLoss));
  assert.ok(Number.isFinite(after.perplexity));
  assert.ok(after.perplexity >= 1);
  assert.ok(after.averageLoss < before.averageLoss);
});

test("evaluation rejects empty or invalid input", () => {
  const model = ContextNeuralLanguageModel.fromTexts(["नमस्ते"]);
  assert.throws(() => evaluate(model, [" "]), /non-empty/);
  assert.throws(() => evaluate({}, ["text"]), /compatible/);
});
