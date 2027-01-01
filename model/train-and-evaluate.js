"use strict";

const fs = require("node:fs");
const { ContextNeuralLanguageModel } = require("./context-neural");
const { prepareCorpus } = require("./prepare-corpus");
const { evaluate } = require("./evaluate");

function trainAndEvaluate(corpusPath, outputPath, options = {}) {
  if (!corpusPath || !outputPath) {
    throw new Error("Usage: node model/train-and-evaluate.js <corpus.txt> <model.json>");
  }
  const lines = fs.readFileSync(corpusPath, "utf8").split(/\r?\n/u);
  const split = prepareCorpus(lines, { validationRatio: options.validationRatio ?? 0.2 });
  const model = ContextNeuralLanguageModel.fromTexts(split.training);
  const training = model.train(split.training, {
    epochs: options.epochs ?? 20,
    learningRate: options.learningRate ?? 0.06
  });
  const validation = evaluate(model, split.validation);
  model.save(outputPath);
  return {
    trainingExamples: split.training.length,
    validationExamples: split.validation.length,
    vocabularySize: model.vocab.length,
    training,
    validation,
    outputPath
  };
}

if (require.main === module) {
  try {
    const result = trainAndEvaluate(process.argv[2], process.argv[3]);
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  } catch (error) {
    process.stderr.write(error.message + "\n");
    process.exitCode = 1;
  }
}

module.exports = { trainAndEvaluate };
