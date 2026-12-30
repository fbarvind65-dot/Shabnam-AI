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

test("training improves next-word prediction on the training corpus", () => {
  const texts = ["hello world", "hello shabnam", "नमस्ते दुनिया", "नमस्ते शबनम"];
  const model = WordContextNeuralModel.fromTexts(texts);
  const before = evaluateWordModel(model, texts);
  model.train(texts, { epochs: 30, learningRate: 0.08 });
  const after = evaluateWordModel(model, texts);
  assert.ok(after.averageLoss < before.averageLoss,
    `expected training loss to fall: before=${before.averageLoss}, after=${after.averageLoss}`);
});

test("word generation is reproducible with a seeded random source", () => {
  const texts = ["hello world", "hello shabnam", "नमस्ते दुनिया", "नमस्ते शबनम"];
  const model = WordContextNeuralModel.fromTexts(texts);
  model.train(texts, { epochs: 10 });
  const randomA = () => 0.37;
  const randomB = () => 0.37;
  assert.equal(
    model.generate("hello", { maxNewTokens: 8, random: randomA }),
    model.generate("hello", { maxNewTokens: 8, random: randomB })
  );
});
