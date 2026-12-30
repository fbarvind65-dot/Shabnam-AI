"use strict";

const fs = require("node:fs");
const { WordContextNeuralModel } = require("./word-context-neural");

function trainWordModel(corpusPath, outputPath, options = {}) {
  if (!corpusPath || !outputPath) {
    throw new Error("Usage: node model/train-word.js <corpus.txt> <model.json>");
  }
  const texts = fs.readFileSync(corpusPath, "utf8").split(/\r?\n/u)
    .map((line) => line.trim()).filter(Boolean);
  const model = WordContextNeuralModel.fromTexts(texts);
  const metrics = model.train(texts, {
    epochs: options.epochs ?? 20,
    learningRate: options.learningRate ?? 0.05
  });
  model.save(outputPath);
  return { ...metrics, trainingExamples: texts.length, outputPath };
}

if (require.main === module) {
  try {
    process.stdout.write(JSON.stringify(trainWordModel(process.argv[2], process.argv[3]), null, 2) + "\n");
  } catch (error) {
    process.stderr.write(error.message + "\n");
    process.exitCode = 1;
  }
}

module.exports = { trainWordModel };
