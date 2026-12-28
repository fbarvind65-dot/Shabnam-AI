const test = require("node:test");
const assert = require("node:assert/strict");
const { answer, arithmeticReply, retrieveMemory, knowledgeReply } = require("./brain");

test("answers greetings in Hindi", () => {
  assert.match(answer("Namaste"), /Shabnam hoon/);
});

test("answers basic arithmetic without eval", () => {
  assert.equal(arithmeticReply("25 + 17 kitna hai?"), "जवाब: 42");
  assert.equal(arithmeticReply("8 / 0"), "शून्य से भाग नहीं कर सकते।");
  assert.equal(arithmeticReply("17 % 5"), "जवाब: 2");
});

test("identifies itself as Shabnam and its own code", () => {
  assert.match(answer("Tumhara naam kya hai?"), /Shabnam/);
  assert.match(answer("Tumhara naam kya hai?"), /अपने कोड/);
});

test("explains supported abilities honestly", () => {
  assert.match(answer("Tum kya kar sakti ho?"), /सामान्य जानकारी/);
});

test("does not route to external AI providers", () => {
  const reply = answer("Gemini ya Cloudflare use karti ho?");
  assert.match(reply, /Shabnam/);
  assert.doesNotMatch(reply, /API call/i);
});

test("retrieves a relevant saved memory", () => {
  const memories = [{ category: "knowledge", text: "Shabnam app ka naam Shabnam AI hai" }];
  assert.match(retrieveMemory("Maine Shabnam ke baare mein kya save kiya?", memories), /Shabnam app ka naam/);
});

test("answers known general knowledge from its own knowledge base", () => {
  assert.match(knowledgeReply("भारत की राजधानी क्या है?"), /नई दिल्ली/);
  assert.match(knowledgeReply("Explain how rain forms"), /सूरज की गर्मी/);
  assert.match(knowledgeReply("चाँद क्या है?"), /प्राकृतिक उपग्रह/);
});

test("does not invent answers outside its knowledge base", () => {
  assert.match(answer("Tell me the latest discovery in astrophysics"), /जानकारी में नहीं है/);
});
