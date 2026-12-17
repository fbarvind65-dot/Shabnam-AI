const SYSTEM_PROMPT = `You are Shabnam, a helpful personal AI assistant. Speak naturally in the language the user uses, especially Hindi/Hinglish. Be kind, clear, and honest. Help with learning, everyday questions, and software development. For coding tasks, explain assumptions and provide complete, practical code when appropriate. Never claim to have changed files, deployed a site, or performed an action unless a connected tool actually did it. Do not ask users to share passwords, API keys, or private credentials. Keep responses age-appropriate and safe.`;

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Only POST requests are supported." });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({
      error: "AI backend abhi configure nahi hai. Hosting ke server-side environment mein OPENAI_API_KEY set karna hoga."
    });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch {
      return res.status(400).json({ error: "Invalid JSON request." });
    }
  }

  const messages = Array.isArray(body && body.messages) ? body.messages : [];
  const safeMessages = messages
    .filter((item) =>
      item &&
      (item.role === "user" || item.role === "assistant") &&
      typeof item.content === "string"
    )
    .slice(-12)
    .map((item) => ({
      role: item.role,
      content: item.content.slice(0, 4000)
    }));

  if (!safeMessages.length || safeMessages[safeMessages.length - 1].role !== "user") {
    return res.status(400).json({ error: "A user message is required." });
  }

  try {
    const upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + process.env.OPENAI_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-6-luna",
        instructions: SYSTEM_PROMPT,
        input: safeMessages,
        max_output_tokens: 900
      })
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      console.error("AI provider error:", upstream.status, data && data.error && data.error.code);
      return res.status(502).json({
        error: "AI service se jawab nahi mila. Server settings aur API usage check karni hogi."
      });
    }

    const answer = Array.isArray(data.output)
      ? data.output
          .filter((item) => item && item.type === "message" && Array.isArray(item.content))
          .flatMap((item) => item.content)
          .filter((part) => part && part.type === "output_text" && typeof part.text === "string")
          .map((part) => part.text)
          .join("\n")
          .trim()
      : "";
    if (!answer) {
      return res.status(502).json({ error: "AI ne khaali jawab diya. Dobara try karo." });
    }
    return res.status(200).json({ reply: answer });
  } catch (error) {
    console.error("AI request failed:", error && error.message);
    return res.status(502).json({ error: "AI server se connection nahi ho paya." });
  }
};
