"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { ContextNeuralLanguageModel } = require("./context-neural");

const input = process.argv[2] || path.join(__dirname, "corpus.txt");
const output = process.argv[3] || path.join(__dirname, "shabnam-context-model.json");
const texts = fs.readFileSync(input, "utf8").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
const model = ContextNeuralLanguageModel.fromTexts(texts);
const metrics = model.train(texts, { epochs: 24, learningRate: 0.05 });
model.save(output);
console.log(JSON.stringify({ output, ...metrics }, null, 2));
