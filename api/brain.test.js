const test = require("node:test");
const assert = require("node:assert/strict");
const { answer, needsLanguageModel } = require("./brain");

test("answers greetings in Hindi", () => {
  assert.match(answer("Namaste"), /Main Shabnam hoon/);
});

test("answers basic arithmetic without eval", () => {
  assert.equal(answer("25 + 17 kitna hai?"), "Jawab: 42");
  assert.equal(answer("8 / 0"), "Zero se divide nahi kar sakte.");
});

test("identifies itself as Shabnam", () => {
  assert.match(answer("Tumhara naam kya hai?"), /Shabnam/);
});

test("explains current supported capabilities honestly", () => {
  assert.match(answer("Tum kya kar sakti ho?"), /language model jodna baaki hai/);
});

test("does not call Gemini", () => {
  assert.match(answer("Gemini use karti ho?"), /Gemini API call nahi hoti/);
});

test("can retrieve a saved memory", () => {
  const memories = [{ category: "knowledge", text: "Shabnam app ka naam Shabnam AI hai" }];
  assert.match(answer("Maine Shabnam ke baare mein kya save kiya?", memories), /Shabnam app ka naam/);
});

test("flags general questions for the independent on-device model", () => {
  assert.equal(needsLanguageModel("Explain how rain forms"), true);
  assert.equal(needsLanguageModel("Namaste"), false);
  assert.equal(needsLanguageModel("25 + 17 kitna hai?"), false);
});
