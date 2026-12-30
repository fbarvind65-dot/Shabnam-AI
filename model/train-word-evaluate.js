"use strict";

const fs = require("node:fs");
const { prepareCorpus } = require("./prepare-corpus");
const { WordContextNeuralModel } = require("./word-context-neural");
const { evaluateWordModel } = require("./evaluate-word");

function trainAndEvaluateWord(corpusPath, outputPath, options = {}) {
  if (!corpusPath || !outputPath) {
    throw new Error("Usage: node model/train-word-evaluate.js <corpus.txt> <model.json>");
  }
  const lines = fs.readFileSync(corpusPath, "utf8").split(/\r?\n/u);
  const split = prepareCorpus(lines, { validationRatio: options.validationRatio ?? 0.2,
    seed: options.seed ?? 42 });
  const model = WordContextNeuralModel.fromTexts(split.training);
  const training = model.train(split.training, { epochs: options.epochs ?? 20,
    learningRate: options.learningRate ?? 0.05 });
  const validation = evaluateWordModel(model, split.validation);
  model.save(outputPath);
  return { trainingExamples: split.training.length, validationExamples: split.validation.length,
    training, validation, outputPath };
}

if (require.main === module) {
  try {
    process.stdout.write(JSON.stringify(trainAndEvaluateWord(process.argv[2], process.argv[3]), null, 2) + "\n");
  } catch (error) {
    process.stderr.write(error.message + "\n");
    process.exitCode = 1;
  }
}

module.exports = { trainAndEvaluateWord };
