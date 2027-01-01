"use strict";

const { WordContextNeuralModel } = require("./word-context-neural");

function generateFromModelFile(modelPath, prompt, options = {}) {
  if (!modelPath) throw new Error("A model file path is required.");
  if (typeof prompt !== "string") throw new Error("Prompt must be text.");
  const model = WordContextNeuralModel.load(modelPath);
  return {
    prompt,
    response: model.generate(prompt, {
      maxNewTokens: options.maxNewTokens ?? 24,
      temperature: options.temperature ?? 0.8,
      random: options.random
    }),
    vocabularySize: model.vocab.length
  };
}

if (require.main === module) {
  try {
    const result = generateFromModelFile(process.argv[2], process.argv.slice(3).join(" "));
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  } catch (error) {
    process.stderr.write(error.message + "\n");
    process.exitCode = 1;
  }
}

module.exports = { generateFromModelFile };
