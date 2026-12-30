"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { trainAndEvaluate } = require("./train-and-evaluate");
const { ContextNeuralLanguageModel } = require("./context-neural");

test("trains only on training examples, evaluates held-out data, and saves model", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "shabnam-model-"));
  const corpus = path.join(dir, "corpus.txt");
  const output = path.join(dir, "model.json");
  try {
    fs.writeFileSync(corpus, "नमस्ते दुनिया\nशबनम सीखती है\nHello world\nAI learns patterns\n", "utf8");
    const result = trainAndEvaluate(corpus, output, { epochs: 2, validationRatio: 0.25 });
    assert.equal(result.trainingExamples, 3);
    assert.equal(result.validationExamples, 1);
    assert.ok(result.validation.tokens > 0);
    assert.ok(Number.isFinite(result.validation.perplexity));
    assert.equal(ContextNeuralLanguageModel.load(output).vocab.length, result.vocabularySize);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("requires both input and output paths", () => {
  assert.throws(() => trainAndEvaluate("", ""), /Usage:/);
});
