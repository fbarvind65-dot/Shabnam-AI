const { answer } = require("./brain");
const { verifyOwnerRequest } = require("../lib/firebase-admin");

const MAX_MESSAGE_LENGTH = 1800;
const MAX_MESSAGES = 12;
const MAX_MEMORIES = 30;
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const CODING_INTENT = /code|coding|program|debug|error|bug|test|\bapp\b|application|android|website|\bapi\b|database|github|build|deploy|kotlin|javascript|python|java|कोड|प्रोग्राम|ऐप|वेबसाइट|एरर|डिबग|गिटहब/i;

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    const connected = Boolean(process.env.GEMINI_API_KEY);
    return res.status(200).json({
      ok: true,
      service: "shabnam-coding-specialist",
      mode: "coding-specialist",
      engine: connected ? MODEL : "coding-router-only",
      provider: connected ? "gemini" : "not-configured",
      externalAi: connected,
      geminiConnected: connected,
      cloudflareConnected: false
    });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Only GET and POST requests are supported." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); }
    catch { return res.status(400).json({ error: "Invalid JSON request." }); }
  }

  try {
    await verifyOwnerRequest(req);
  } catch (error) {
    return res.status(401).json({ error: "Owner authentication required." });
  }

  const incoming = Array.isArray(body && body.messages) ? body.messages : [];
  const messages = incoming
    .filter((item) => item && (item.role === "user" || item.role === "assistant") && typeof item.content === "string")
    .slice(-MAX_MESSAGES)
    .map((item) => ({ role: item.role, content: item.content.slice(0, MAX_MESSAGE_LENGTH) }));

  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return res.status(400).json({ error: "A user message is required." });
  }

  const memories = Array.isArray(body && body.memories)
    ? body.memories
        .filter((item) => item && ["personal", "conversation", "knowledge"].includes(item.category) && typeof item.text === "string")
        .slice(0, MAX_MEMORIES)
        .map((item) => ({ category: item.category, text: item.text.slice(0, 500) }))
    : [];

  const latest = messages[messages.length - 1].content;
  if (!CODING_INTENT.test(latest)) {
    return res.status(200).json({
      reply: answer(latest, memories, messages),
      needsModel: false,
      mode: "coding-specialist",
      engine: "coding-router-only",
      externalAi: false
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "Online coding model is not configured. Add GEMINI_API_KEY to the server environment."
    });
  }

  const contents = messages.map((item) => ({
    role: item.role === "assistant" ? "model" : "user",
    parts: [{ text: item.content }]
  }));
  const memoryText = memories.map((item) => "[" + item.category + "] " + item.text).join("\n");
  const systemInstruction = [
    "You are Shabnam, a coding specialist. Answer programming, debugging, testing, code review, Android, web, API, database, and GitHub engineering tasks only.",
    "Give correct, runnable code with language labels, explain assumptions, and include tests or verification steps for non-trivial changes.",
    "If a request is not a coding task, politely redirect it to a coding task.",
    "For cybersecurity, help only with authorized defensive security, secure coding, and code review. Do not assist unauthorized access, malware, credential theft, or evasion.",
    "Never claim code was executed, tested, deployed, or changed unless a tool actually did it.",
    "Use the conversation's language where practical. Keep secrets, API keys, and credentials out of generated output.",
    memoryText ? "Relevant user-provided project context:\n" + memoryText : ""
  ].filter(Boolean).join("\n");

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(MODEL) + ":generateContent?key=" + encodeURIComponent(apiKey),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents,
          generationConfig: { temperature: 0.2, maxOutputTokens: 4096 }
        }),
        signal: AbortSignal.timeout(45000)
      }
    );

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Gemini API request failed with status:", response.status);
      return res.status(response.status === 429 ? 429 : 502).json({
        error: response.status === 429
          ? "Online coding model is busy. Please retry shortly."
          : "Online coding model could not complete the request."
      });
    }

    const reply = data && data.candidates && data.candidates[0] &&
      data.candidates[0].content && data.candidates[0].content.parts
        ? data.candidates[0].content.parts.map((part) => part.text || "").join("").trim()
        : "";
    if (!reply) {
      return res.status(502).json({ error: "Online coding model returned an empty response." });
    }

    return res.status(200).json({
      reply,
      needsModel: false,
      mode: "coding-specialist",
      engine: MODEL,
      provider: "gemini",
      externalAi: true
    });
  } catch (error) {
    console.error("Gemini request failed:", error && error.name);
    return res.status(504).json({ error: "Online coding model timed out or is temporarily unavailable." });
  }
};
