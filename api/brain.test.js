const test = require("node:test");
const assert = require("node:assert/strict");
const { answer, arithmeticReply, retrieveMemory, knowledgeReply } = require("./brain");

test("answers greetings in Hindi", () => {
  assert.match(answer("Namaste"), /Shabnam/);
});

test("answers basic arithmetic without eval", () => {
  assert.equal(arithmeticReply("25 + 17 kitna hai?"), "जवाब: 42");
  assert.equal(arithmeticReply("8 / 0"), "शून्य से भाग नहीं कर सकते।");
  assert.equal(arithmeticReply("17 % 5"), "जवाब: 2");
  assert.equal(arithmeticReply("25 - 17"), "जवाब: 8");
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

test("explains artificial intelligence when asked in Hindi", () => {
  const reply = answer("मुझे आर्टिफिशियल इंटेलिजेंस समझाओ।");
  assert.match(reply, /कृत्रिम बुद्धिमत्ता/);
  assert.match(reply, /कंप्यूटर/);
  assert.match(reply, /गलत जवाब/);
});

test("does not invent answers outside its knowledge base", () => {
  assert.match(answer("Tell me the latest discovery in astrophysics"), /जानकारी में नहीं है/);
});

test("answers additional built-in science and India knowledge", () => {
  assert.match(knowledgeReply("पानी कितने डिग्री पर उबलता है?"), /100°C/);
  assert.match(knowledgeReply("भारत कब स्वतंत्र हुआ?"), /15 अगस्त 1947/);
  assert.match(knowledgeReply("What is the internet?"), /नेटवर्कों का नेटवर्क/);
});

test("uses previous question for a short follow-up", () => {
  const conversation = [
    { role: "user", content: "भारत की राजधानी क्या है?" },
    { role: "assistant", content: "भारत की राजधानी नई दिल्ली है।" },
    { role: "user", content: "और बताओ" }
  ];
  assert.match(answer("और बताओ", [], conversation), /नई दिल्ली/);
});
