"use strict";

// Usage: node model/train.js model/corpus.txt model/shabnam-model.json
const fs = require("node:fs");
const path = require("node:path");
const { TinyNeuralLanguageModel } = require("./tiny-neural");

const corpusPath = process.argv[2] || path.join(__dirname, "corpus.txt");
const outputPath = process.argv[3] || path.join(__dirname, "shabnam-model.json");
const corpus = fs.readFileSync(corpusPath, "utf8");
const texts = corpus.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
const model = TinyNeuralLanguageModel.fromTexts(texts);
const metrics = model.train(texts, { epochs: 20, learningRate: 0.08 });
model.save(outputPath);
process.stdout.write(JSON.stringify({ saved: outputPath, ...metrics }, null, 2) + "\n");
