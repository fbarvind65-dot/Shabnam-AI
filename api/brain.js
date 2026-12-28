const SHABNAM_IDENTITY = "Main Shabnam hoon, tumhari personal AI assistant.";

function normalize(value) {
  return String(value || "").toLocaleLowerCase("hi-IN").replace(/[!?.,;:]+/g, " ").replace(/\s+/g, " ").trim();
}

function latestUserText(messages) {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i] && messages[i].role === "user" && typeof messages[i].content === "string") {
      return messages[i].content.trim();
    }
  }
  return "";
}

function memoryReply(text, memories) {
  const q = normalize(text);
  const matches = memories.filter((item) => {
    const m = normalize(item.text);
    return m && (q.includes(m) || m.includes(q));
  });
  if (matches.length) {
    return "Meri saved memory mein ye baat mili: " + matches.slice(0, 3).map((item) => item.text).join(" | ");
  }
  return null;
}

function arithmeticReply(text) {
  const compact = String(text).replace(/,/g, "").trim();
  const match = compact.match(/^\s*(-?\d+(?:\.\d+)?)\s*([+*/-])\s*(-?\d+(?:\.\d+)?)\s*[=?]?\s*$/);
  if (!match) return null;
  const a = Number(match[1]);
  const b = Number(match[3]);
  let result;
  if (match[2] === "+") result = a + b;
  if (match[2] === "-") result = a - b;
  if (match[2] === "*") result = a * b;
  if (match[2] === "/") {
    if (b === 0) return "Zero se divide nahi kar sakte.";
    result = a / b;
  }
  return Number.isFinite(result) ? "Jawab: " + result : "Is calculation ka result nikal nahi paayi.";
}

function answer(text, memories = []) {
  const q = normalize(text);
  if (!q) return "Apna sawaal likho, main samajhne ki koshish karungi.";

  const math = arithmeticReply(text);
  if (math) return math;

  if (/^(hi|hello|hey|namaste|namaskar|hii|helo|salam)$/.test(q)) {
    return "Namaste! Main Shabnam hoon. Batao, aaj kis kaam mein madad chahiye?";
  }
  if (/(tumhara naam|aapka naam|who are you|who r u|kaun ho)/.test(q)) {
    return SHABNAM_IDENTITY + " Mera current Brain Engine coding-based hai.";
  }
  if (/(tum kya kar sakti|kya kar sakte|help|madad)/.test(q)) {
    return "Main abhi basic chat, greeting, simple calculation, Shabnam project ke baare mein jaankari aur saved-memory lookup kar sakti hoon. Mushkil ya naye sawaalon ke liye is version mein abhi language model joda nahi gaya hai.";
  }
  if (/(gemini|google ai)/.test(q)) {
    return "Is Brain Engine mein Gemini API call nahi hoti. Ye Shabnam ka alag, coding-based response engine hai.";
  }
  if (/(shabnam|project|app|application|brain|dimag)/.test(q)) {
    return "Shabnam project mein abhi Text/Voice/3D interface, Firebase memory aur Android offline bridge alag modules hain. Ye online endpoint ab Gemini ke bajay local coding-based Brain Engine ko call karta hai.";
  }
  if (/(dhanyavaad|shukriya|thanks|thank you)/.test(q)) {
    return "Aapka swagat hai. Aur kya samajhna hai?";
  }

  const remembered = memoryReply(text, memories);
  if (remembered) return remembered;

  if (/(samjhao|meaning|matlab|kya hota)/.test(q)) {
    return "Main is sawaal ko abhi poori tarah samajh nahi paayi. Kripya ek chhota, seedha sawaal ya jis shabd ka matlab chahiye woh bhejo.";
  }

  return "Maine tumhara message receive kiya, lekin mere current coding-based Brain Engine mein abhi general language understanding nahi hai. Iske liye agle phase mein ek independent open model integrate karna hoga. Gemini ko yahan call nahi kiya ja raha.";
}

module.exports = { answer };
