const SHABNAM_IDENTITY = "Main Shabnam hoon, tumhari personal AI assistant.";

function normalize(value) {
  return String(value || "")
    .toLocaleLowerCase("hi-IN")
    .replace(/[!?.,;:]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function arithmeticReply(text) {
  const compact = String(text).replace(/,/g, "").trim();
  const match = compact.match(/(?:^|[^\d.])(-?\d+(?:\.\d+)?)\s*([+*/-])\s*(-?\d+(?:\.\d+)?)(?:[^\d.]|$)/);
  if (!match) return null;

  const a = Number(match[1]);
  const b = Number(match[3]);
  let result;
  switch (match[2]) {
    case "+": result = a + b; break;
    case "-": result = a - b; break;
    case "*": result = a * b; break;
    case "/":
      if (b === 0) return "Zero se divide nahi kar sakte.";
      result = a / b;
      break;
    default: return null;
  }
  return Number.isFinite(result) ? "Jawab: " + result : "Is calculation ka result nikal nahi paayi.";
}

function findMemory(text, memories) {
  const q = normalize(text);
  const asksForMemory = /(yaad|memory|remember|save kiya|bataya tha|maine kaha tha)/.test(q);
  if (!asksForMemory) return null;

  const matches = memories.filter((item) =>
    item && typeof item.text === "string" && item.text.trim()
  );
  if (!matches.length) return "Abhi tumhari saved memory mein koi matching note nahi mila.";

  const terms = q.split(" ").filter((word) => word.length > 2 && !/^(meri|mujhe|kya|yaad|memory|remember|batao|hai|tha|thi)$/.test(word));
  const ranked = matches
    .map((item) => ({
      item,
      score: terms.reduce((sum, term) => sum + (normalize(item.text).includes(term) ? 1 : 0), 0)
    }))
    .sort((a, b) => b.score - a.score);
  const selected = ranked.filter((entry) => entry.score > 0).slice(0, 3);
  const output = (selected.length ? selected : ranked.slice(0, 3)).map(({ item }) => item.text);
  return "Tumhari saved memory se: " + output.join(" | ");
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
    return "Main abhi greeting, simple calculation, Shabnam project ke kuch sawaal aur saved-memory lookup kar sakti hoon. General open-ended sawaalon ke liye abhi independent language model jodna baaki hai.";
  }

  if (/(gemini|google ai)/.test(q)) {
    return "Is Brain Engine mein Gemini API call nahi hoti. Ye Shabnam ka alag, coding-based response engine hai.";
  }

  const remembered = findMemory(text, memories);
  if (remembered) return remembered;

  if (/(shabnam|project|app|application|brain|dimag)/.test(q)) {
    return "Shabnam ke Text/Voice/3D interface, Firebase memory aur Android offline bridge alag modules hain. Is online endpoint par ab Gemini ke bajay Shabnam ka coding-based Brain Engine chalta hai.";
  }

  if (/(dhanyavaad|shukriya|thanks|thank you)/.test(q)) {
    return "Aapka swagat hai. Aur kya samajhna hai?";
  }

  return "Maine tumhara message receive kiya, lekin mere current coding-based Brain Engine mein abhi general language understanding nahi hai. Iske liye agle phase mein ek independent open model integrate karna hoga. Gemini ko yahan call nahi kiya ja raha.";
}

function needsLanguageModel(text) {
  const q = normalize(text);
  if (!q) return false;
  if (arithmeticReply(text) !== null) return false;
  if (/^(hi|hello|hey|namaste|namaskar|hii|helo|salam)$/.test(q)) return false;
  if (/(tumhara naam|aapka naam|who are you|who r u|kaun ho)/.test(q)) return false;
  if (/(tum kya kar sakti|kya kar sakte|help|madad)/.test(q)) return false;
  if (/(gemini|google ai)/.test(q)) return false;
  if (/(yaad|memory|remember|save kiya|bataya tha|maine kaha tha)/.test(q)) return false;
  if (/(shabnam|project|app|application|brain|dimag)/.test(q)) return false;
  if (/(dhanyavaad|shukriya|thanks|thank you)/.test(q)) return false;
  return true;
}

module.exports = { answer, needsLanguageModel };
