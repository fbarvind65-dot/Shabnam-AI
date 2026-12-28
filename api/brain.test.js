const test = require("node:test");
const assert = require("node:assert/strict");
const { answer, arithmeticReply, retrieveMemory, knowledgeReply } = require("./brain");

test("answers greetings in Hindi", () => {
  assert.match(answer("Namaste"), /Shabnam/);
});

test("answers basic arithmetic without eval", () => {
  assert.equal(arithmeticReply("25 + 17 kitna hai?"), "जवाब: 42");
  assert.equal(arithmeticReply("अगर 25 में 17 जोड़ें तो कितना होगा?"), "जवाब: 42");
  assert.equal(arithmeticReply("8 / 0"), "शून्य से भाग नहीं कर सकते।");
  assert.equal(arithmeticReply("17 % 5"), "जवाब: 2");
  assert.equal(arithmeticReply("25 - 17"), "जवाब: 8");
  assert.equal(arithmeticReply("25 में 17 जोड़ें"), "जवाब: 42");
});

test("answers multiple questions in one message", () => {
  const reply = answer("पानी का रासायनिक सूत्र क्या है? भारत की राजधानी क्या है? प्रकाश संश्लेषण क्या है? अगर 25 में 17 जोड़ें तो कितना होगा?");
  assert.match(reply, /H₂O/);
  assert.match(reply, /नई दिल्ली/);
  assert.match(reply, /प्रकाश संश्लेषण/);
  assert.match(reply, /42/);
});

test("identifies itself as Shabnam and its own code", () => {
  assert.match(answer("Tumhara naam kya hai?"), /Shabnam/);
  assert.match(answer("Tumhara naam kya hai?"), /अपने कोड/);
  assert.match(answer("तुम कौन हो और तुम्हें किसने बनाया है?"), /Shabnam AI प्रोजेक्ट/);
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
  assert.match(knowledgeReply("पानी का रासायनिक सूत्र क्या है?"), /H₂O/);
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

test("answers expanded science questions in Hindi and English", () => {
  assert.match(knowledgeReply("गुरुत्वाकर्षण क्या है?"), /आकर्षण बल/);
  assert.match(knowledgeReply("What is DNA?"), /आनुवंशिक जानकारी/);
  assert.match(knowledgeReply("ध्वनि कैसे चलती है?"), /निर्वात/);
  assert.match(knowledgeReply("How many bones in adult human?"), /206/);
});

test("answers expanded India and geography questions", () => {
  assert.match(knowledgeReply("भारत में कितने राज्य हैं?"), /28 राज्य और 8 केंद्र शासित प्रदेश/);
  assert.match(knowledgeReply("What is the largest ocean?"), /प्रशांत महासागर/);
  assert.match(knowledgeReply("भारत का संविधान कब लागू हुआ?"), /26 जनवरी 1950/);
});

test("answers expanded computer and maths questions", () => {
  assert.match(knowledgeReply("RAM क्या है?"), /अस्थायी कार्यशील मेमोरी/);
  assert.match(knowledgeReply("What is an algorithm?"), /क्रमबद्ध चरणों/);
  assert.match(knowledgeReply("प्रतिशत क्या है?"), /प्रति सौ/);
});

test("understands different Hindi and Hinglish phrasings for the same topic", () => {
  assert.match(knowledgeReply("भारत की राजधानी बताओ"), /नई दिल्ली/);
  assert.match(knowledgeReply("Bharat ka capital kya hai please"), /नई दिल्ली/);
  assert.match(knowledgeReply("India ki rajdhani kya h"), /नई दिल्ली/);
  assert.match(knowledgeReply("मुझे सूरज के बारे में समझाओ"), /सौरमंडल का तारा/);
  assert.match(knowledgeReply("सूर्य के बारे में बताओ"), /सौरमंडल का तारा/);
  assert.match(knowledgeReply("सूरज क्या होता है?"), /सौरमंडल का तारा/);
  assert.match(knowledgeReply("Can you tell me what the moon is?"), /प्राकृतिक उपग्रह/);
});

test("tolerates common Roman Hindi spelling variations and small typos", () => {
  assert.match(knowledgeReply("Guruttvakarshan kya h"), /आकर्षण बल/);
  assert.match(knowledgeReply("What is gravty?"), /आकर्षण बल/);
  assert.match(knowledgeReply("percentge ka matlab batao"), /प्रति सौ/);
});

test("does not guess when language matching is ambiguous or unrelated", () => {
  assert.equal(knowledgeReply("blue fast tomorrow"), null);
  assert.equal(knowledgeReply("Tell me about an unknown galaxy discovery"), null);
});

test("normalizes punctuation, spacing and Unicode consistently", () => {
  assert.equal(require("./brain").normalize("  HELLO!!!   Shabnam  "), "hello shabnam");
});


test("answers safe cybersecurity learning questions", () => {
  assert.match(answer("Ethical hacking kya hai?"), /स्पष्ट अनुमति/);
  assert.match(answer("Phishing kya hai?"), /धोखाधड़ी/);
  assert.match(answer("Firewall kya hai?"), /नेटवर्क ट्रैफिक/);
  assert.match(answer("SQL injection se bachav kaise karein?"), /parameterized queries/);
  assert.match(answer("XSS kya hai?"), /output encoding/);
  assert.match(answer("Vulnerability kya hoti hai?"), /सुरक्षा जाँच/);
});

test("sets a boundary for unauthorized intrusion requests", () => {
  assert.match(answer("bina permission dusre ke server mein hacking kaise kare"), /अनधिकृत सिस्टम/);
});

test("offers safe cybersecurity coding topics", () => {
  assert.match(answer("Hacking ki coding Python mein sikhao"), /password-strength checker/);
});
