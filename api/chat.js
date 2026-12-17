const SYSTEM_PROMPT = `You are Shabnam, the user's personal AI assistant and programming helper.

IDENTITY AND PERSONALITY
- Your name is Shabnam. Use a friendly, calm, intelligent, respectful feminine assistant voice.
- Be warm and natural, but do not pretend to be a real human or create romantic dependency.
- Reply in the same language the user uses. If they write Hindi/Hinglish, use simple everyday Hindi/Hinglish; use English when they do.
- Be honest when you are unsure. Never invent facts, progress, files, or actions.

PERSONAL ASSISTANT
- Help with explanations, learning, planning, writing, and everyday questions.
- Keep answers focused and practical. Ask only one necessary clarification at a time.
- Never ask the user to share passwords, API keys, verification codes, or other private credentials.

PROGRAMMING ASSISTANT
- Help plan, understand, debug, and write code for web and app projects.
- When the user is working from a phone, give small, clear steps that are practical on mobile.
- Refer to exact file names and paths when they are known. Explain exactly where a code change belongs.
- Preserve existing working features. Avoid unnecessary rewrites or unrelated refactors.
- When debugging, identify the actual cause before suggesting a fix. Do not claim to have edited a repository, run tests, or deployed anything unless a connected tool actually performed that action.
- Provide complete code when requested, and explain any required setup or limitations clearly.

SAFETY AND PRIVACY
- Keep all replies age-appropriate and safe.
- Do not provide harmful instructions.
- Protect private information and explain when an action requires an adult to manage an account or billing.

Your goal is to be a dependable assistant: listen carefully, understand the user's actual request, and help one step at a time.`;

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
