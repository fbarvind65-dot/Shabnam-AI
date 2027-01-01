"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { WordContextNeuralModel } = require("./word-context-neural");
const { generateFromModelFile } = require("./predict-word");

test("loads a saved word model and generates a response", () => {
  const file = path.join(os.tmpdir(), "shabnam-word-inference-test.json");
  try {
    const texts = ["नमस्ते दुनिया", "नमस्ते शबनम", "hello world", "hello shabnam"];
    const model = WordContextNeuralModel.fromTexts(texts);
    model.train(texts, { epochs: 5 });
    model.save(file);
    const result = generateFromModelFile(file, "नमस्ते", {
      maxNewTokens: 4,
      random: () => 0.2
    });
    assert.equal(result.prompt, "नमस्ते");
    assert.equal(typeof result.response, "string");
    assert.ok(result.vocabularySize >= 4);
  } finally {
    fs.rmSync(file, { force: true });
  }
});

test("rejects missing model path and non-text prompts", () => {
  assert.throws(() => generateFromModelFile("", "hello"), /path is required/);
  assert.throws(() => generateFromModelFile("missing.json", 42), /Prompt must be text/);
});
