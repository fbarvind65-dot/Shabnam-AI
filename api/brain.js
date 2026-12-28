const SHABNAM_IDENTITY = "Main Shabnam hoon, tumhari personal AI assistant.";

const KNOWLEDGE = [
  { keys: ["bharat ki rajdhani", "भारत की राजधानी", "india capital", "capital of india"], reply: "भारत की राजधानी नई दिल्ली है। यह देश की केंद्र सरकार और संसद का मुख्यालय भी है।" },
  { keys: ["suraj kya hai", "sun kya hai", "what is the sun"], reply: "सूरज हमारे सौरमंडल का तारा है। यह मुख्य रूप से हाइड्रोजन और हीलियम से बना है और अपने भीतर होने वाले नाभिकीय संलयन से प्रकाश और ऊष्मा देता है। पृथ्वी पर जीवन के लिए इसकी ऊर्जा बहुत महत्वपूर्ण है।" },
  { keys: ["chand kya hai", "moon kya hai", "what is the moon", "चाँद क्या है", "चंद्रमा क्या है"], reply: "चंद्रमा पृथ्वी का प्राकृतिक उपग्रह है। यह खुद रोशनी नहीं बनाता; सूरज की रोशनी इसकी सतह से परावर्तित होकर हमें दिखाई देती है। इसकी कलाएँ पृथ्वी, चंद्रमा और सूरज की बदलती स्थिति के कारण दिखती हैं।" },
  { keys: ["pani ka chakra", "water cycle", "वर्षा कैसे होती", "barish kaise hoti", "how rain forms"], reply: "सूरज की गर्मी से समुद्र, नदियों और मिट्टी का पानी भाप बनकर ऊपर उठता है। ठंडी हवा में यह भाप छोटी बूंदों वाले बादल बनाती है। बूंदें बड़ी और भारी होने पर बारिश के रूप में गिरती हैं। इस प्रक्रिया को जल चक्र कहते हैं।" },
  { keys: ["prithvi kya hai", "earth kya hai", "what is earth"], reply: "पृथ्वी सूरज से तीसरा ग्रह है। इसकी सतह पर तरल पानी, उपयुक्त तापमान और जीवन के लिए जरूरी वातावरण मौजूद है। पृथ्वी अपनी धुरी पर घूमती है, जिससे दिन और रात होते हैं; सूरज की परिक्रमा से साल बनता है।" },
  { keys: ["computer kya hai", "what is a computer"], reply: "कंप्यूटर एक इलेक्ट्रॉनिक मशीन है जो निर्देशों के अनुसार डेटा लेती है, उसे प्रोसेस करती है और परिणाम देती है। इसके मुख्य हिस्सों में प्रोसेसर, मेमोरी, स्टोरेज और इनपुट-आउटपुट उपकरण शामिल हैं।" },
  { keys: ["ai kya hai", "artificial intelligence", "कृत्रिम बुद्धिमत्ता"], reply: "कृत्रिम बुद्धिमत्ता (AI) ऐसे कंप्यूटर सिस्टम बनाने का क्षेत्र है जो भाषा समझने, पैटर्न पहचानने, अनुमान लगाने और समस्याएँ हल करने जैसे काम कर सकें। अलग-अलग AI सिस्टम की क्षमता और सीमाएँ अलग होती हैं।" },
  { keys: ["photosynthesis", "paudhe khana kaise banate", "प्रकाश संश्लेषण"], reply: "पौधे प्रकाश संश्लेषण में सूरज की रोशनी, पानी और हवा की कार्बन डाइऑक्साइड का उपयोग करके अपना भोजन बनाते हैं। इस प्रक्रिया में ऑक्सीजन भी निकलती है।" }
];

const STOP_WORDS = new Set([
  "kya", "hai", "hain", "ka", "ki", "ke", "ko", "me", "mein", "aur", " batao",
  "mujhe", "please", "plz", "the", "is", "a", "an", "of", "what", "how", "tell",
  "about", "explain", "करो", "बताओ", "क्या", "है", "हैं", "का", "की", "के", "में",
  "मुझे", "और", "एक", "के", "लिए", "कैसे"
]);

function normalize(value) {
  return String(value || "")
    .toLocaleLowerCase("hi-IN")
    .replace(/[!?.,;:()[\]{}"'’“”]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(value) {
  return normalize(value).split(" ").filter((word) => word.length > 1 && !STOP_WORDS.has(word));
}

function arithmeticReply(text) {
  const compact = String(text).replace(/,/g, "").trim();
  const match = compact.match(/(?:^|[^\d.])(-?\d+(?:\.\d+)?)\s*([+*/%-])\s*(-?\d+(?:\.\d+)?)(?:[^\d.]|$)/);
  if (!match) return null;
  const a = Number(match[1]);
  const b = Number(match[3]);
  let result;
  switch (match[2]) {
    case "+": result = a + b; break;
    case "-": result = a - b; break;
    case "*": result = a * b; break;
    case "/":
      if (b === 0) return "शून्य से भाग नहीं कर सकते।";
      result = a / b;
      break;
    case "%":
      if (b === 0) return "शून्य से भाग नहीं कर सकते।";
      result = a % b;
      break;
    default: return null;
  }
  return Number.isFinite(result) ? "जवाब: " + result : "इस गणना का परिणाम नहीं निकाल पाई।";
}

function retrieveMemory(text, memories) {
  const q = normalize(text);
  if (!/(yaad|memory|remember|save kiya|bataya tha|maine kaha|याद|सेव किया)/.test(q)) return null;
  const terms = tokenize(q);
  const ranked = memories
    .filter((item) => item && typeof item.text === "string" && item.text.trim())
    .map((item) => {
      const body = normalize(item.text);
      const score = terms.reduce((total, term) => total + (body.includes(term) ? 1 : 0), 0);
      return { item, score };
    })
    .sort((a, b) => b.score - a.score);
  const selected = ranked.filter((entry) => entry.score > 0).slice(0, 3);
  if (!selected.length) return "तुम्हारी सेव की गई यादों में इस सवाल से जुड़ी जानकारी नहीं मिली।";
  return "तुम्हारी सेव की गई यादों से: " + selected.map(({ item }) => item.text).join(" | ");
}

function knowledgeReply(text) {
  const q = normalize(text);
  let best = null;
  for (const item of KNOWLEDGE) {
    for (const key of item.keys) {
      const k = normalize(key);
      if (q.includes(k) && (!best || k.length > best.length)) best = { item, length: k.length };
    }
  }
  if (best) return best.item.reply;

  const words = new Set(tokenize(q));
  let ranked = KNOWLEDGE.map((item) => {
    const keys = item.keys.flatMap(tokenize);
    const score = keys.reduce((sum, word) => sum + (words.has(word) ? 1 : 0), 0);
    return { item, score };
  }).sort((a, b) => b.score - a.score);
  if (ranked[0]?.score >= 2 && ranked[0].score > ranked[1]?.score) return ranked[0].item.reply;
  return null;
}

function answer(text, memories = [], conversation = []) {
  const q = normalize(text);
  if (!q) return "अपना सवाल लिखो, मैं समझने की कोशिश करूँगी।";

  const math = arithmeticReply(text);
  if (math) return math;

  if (/^(hi|hello|hey|namaste|namaskar|hii|helo|salam|नमस्ते|नमस्कार)$/.test(q)) {
    return "नमस्ते! मैं Shabnam हूँ। बताओ, आज किस काम में मदद चाहिए?";
  }

  if (/(tumhara naam|aapka naam|who are you|who r u|kaun ho|तुम्हारा नाम|आपका नाम)/.test(q)) {
    return SHABNAM_IDENTITY + " मेरा जवाब देने वाला Core Shabnam के अपने कोड पर चलता है।";
  }

  if (/(gemini|cloudflare|google ai)/.test(q)) {\n    return "नहीं। इस संस्करण में Shabnam अपने Core के कोड से जवाब देती है; कोई बाहरी AI सेवा जवाब बनाने के लिए कॉल नहीं होती।";\n  }\n\n  if (/(tum kya kar sakti|kya kar sakte|help|madad|क्या कर सकती|मदद करोगी)/.test(q)) {
    return "मैं बातचीत, सामान्य जानकारी, सरल गणना, तुम्हारी सेव की गई यादें और Shabnam ऐप से जुड़े सवालों में मदद कर सकती हूँ। मेरी जानकारी अभी सीमित है; जिस बात का भरोसेमंद जवाब नहीं होगा, वहाँ मैं साफ बताऊँगी।";
  }

  const remembered = retrieveMemory(text, memories);
  if (remembered) return remembered;

  if (/(shabnam|project|app|application|brain|dimag|शबनम)/.test(q)) {
    return "Shabnam का अपना Core अब अपने कोड में जवाब तैयार करता है। इसमें बातचीत के नियम, गणना, जानकारी खोजने और सेव की गई यादों से सही बात निकालने वाले हिस्से हैं। इसे आगे नए ज्ञान और भाषा-समझ के साथ बढ़ाया जा सकता है।";
  }

  if (/(dhanyavaad|shukriya|thanks|thank you|धन्यवाद|शुक्रिया)/.test(q)) {
    return "स्वागत है। और क्या जानना है?";
  }

  const known = knowledgeReply(text);
  if (known) return known;

  if (conversation.length > 1 && /^(aur|और|kyu|क्यों|kaise|कैसे|example|उदाहरण)/.test(q)) {
    return "तुम्हारा पिछला सवाल ध्यान में है, लेकिन इस छोटे follow-up का मतलब साफ नहीं हुआ। कृपया पूरा सवाल लिखो ताकि गलत जवाब न दूँ।";
  }

  return "यह सवाल मेरी अभी की जानकारी में नहीं है। मैं अंदाज़ा लगाकर गलत जवाब नहीं दूँगी। Shabnam के अपने ज्ञान-भंडार में इस विषय की जानकारी जोड़ने पर मैं इसका जवाब दे पाऊँगी।";
}

module.exports = { answer, arithmeticReply, retrieveMemory, knowledgeReply, normalize };
