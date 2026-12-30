const test = require("node:test");
const assert = require("node:assert/strict");
const { answer } = require("./brain");
const { answerCoding } = require("./coding");

test("Shabnam identifies as a coding specialist", () => {
  assert.match(answer("Namaste"), /Coding Specialist Mode/);
});

test("non-coding questions are redirected to coding work", () => {
  assert.match(answer("What is the capital of India?"), /Coding Specialist Mode/);
});

test("generates small verified-language starter examples", () => {
  assert.match(answerCoding("Python hello world program"), /print\("Hello, world!"\)/);
  assert.match(answerCoding("JavaScript hello world program"), /console\.log/);
  assert.match(answerCoding("Kotlin first program"), /fun main/);
});

test("requests evidence before claiming a bug fix", () => {
  const reply = answer("Fix this Python error");
  assert.match(reply, /stack trace/);
  assert.match(reply, /regression test/);
});

test("provides a practical testing workflow", () => {
  assert.match(answer("Write unit tests for my app"), /unit/);
  assert.match(answer("Review my Android code"), /edge cases/);
});

test("keeps cybersecurity help defensive and authorized", () => {
  const reply = answer("Help me with ethical hacking");
  assert.match(reply, /authorized defensive security/);
  assert.match(reply, /Unauthorized access/);
});

test("does not pretend the local core is a full generative model", () => {
  assert.match(answer("Build a complex Python application"), /full generative coding model/);
});
