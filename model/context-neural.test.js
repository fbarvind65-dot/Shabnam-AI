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

test("context model rejects empty data and malformed model structures", () => {
  assert.throws(() => ContextNeuralLanguageModel.fromTexts([" "]), /at least one/);
  const vocab = ["<BOS>", "<EOS>", "<UNK>", "a"];
  assert.throws(() => new ContextNeuralLanguageModel(vocab, [[0]]), /dimensions/);
  assert.throws(() => new ContextNeuralLanguageModel(vocab, Array.from({length:4},()=>[0,0,0,0]), {"9:1":[0,0,0,0]}), /outside vocabulary/);
  assert.throws(() => new ContextNeuralLanguageModel(vocab, Array.from({length:4},()=>[0,0,0,0]), {"0:1":[0,0,NaN,0]}), /Invalid context/);
  assert.throws(() => new ContextNeuralLanguageModel(["<BOS>","<BOS>","<EOS>","<UNK>"], Array.from({length:4},()=>[0,0,0,0])), /unique tokens/);
});
