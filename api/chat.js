const { answer } = require("./brain");
const { verifyOwnerRequest } = require("../lib/firebase-admin");

const MAX_MESSAGE_LENGTH = 1800;
const MAX_MESSAGES = 12;
const MAX_MEMORIES = 30;

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      service: "shabnam-self-brain",
      engine: "shabnam-core-local-v1",
      provider: "none",
      externalAi: false,
      geminiConnected: false,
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

  try {
    const latest = messages[messages.length - 1].content;
    const reply = answer(latest, memories, messages);
    return res.status(200).json({
      reply,
      needsModel: false,
      engine: "shabnam-core-local-v1",
      externalAi: false
    });
  } catch (error) {
    console.error("Shabnam Core error:", error && error.message);
    return res.status(500).json({ error: "Shabnam Core mein internal error aaya." });
  }
};
