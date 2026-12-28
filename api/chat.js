const { answer, needsLanguageModel } = require("./brain");

const MAX_MESSAGE_LENGTH = 1800;
const MAX_MESSAGES = 12;
const MAX_MEMORIES = 15;

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      service: "shabnam-independent-brain",
      engine: "shabnam-coded-brain-v1",
      provider: "local-rules",
      geminiConnected: false
    });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Only GET and POST requests are supported." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: "Invalid JSON request." });
    }
  }

  const incomingMessages = Array.isArray(body && body.messages) ? body.messages : [];
  const messages = incomingMessages
    .filter((item) =>
      item &&
      (item.role === "user" || item.role === "assistant") &&
      typeof item.content === "string"
    )
    .slice(-MAX_MESSAGES)
    .map((item) => ({
      role: item.role,
      content: item.content.slice(0, MAX_MESSAGE_LENGTH)
    }));

  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return res.status(400).json({ error: "A user message is required." });
  }

  const memories = Array.isArray(body && body.memories)
    ? body.memories
        .filter((item) =>
          item &&
          ["personal", "conversation", "knowledge"].includes(item.category) &&
          typeof item.text === "string"
        )
        .slice(0, MAX_MEMORIES)
        .map((item) => ({
          category: item.category,
          text: item.text.slice(0, 300)
        }))
    : [];

  try {
    const latestText = messages[messages.length - 1].content;
    const reply = answer(latestText, memories);
    const needsModel = needsLanguageModel(latestText);
    return res.status(200).json({ reply, needsModel, engine: "shabnam-coded-brain-v1" });
  } catch (error) {
    console.error("Shabnam Brain Engine error:", error && error.message);
    return res.status(500).json({ error: "Shabnam Brain Engine mein internal error aaya." });
  }
};
