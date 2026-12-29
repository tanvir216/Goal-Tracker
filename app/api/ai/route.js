import { getCurrentUser, jsonError, serverError } from "@/lib/auth";
import { checkRateLimit, rateLimitResponse } from "@/lib/ratelimit";

// AI Study Chat via Groq free API (OpenAI-compatible). Key stays on the server.
export async function POST(req) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in first.", 401);
    const key = process.env.GROQ_API_KEY || process.env.AI_API_KEY || "";
    const bn = true;
    if (!key) {
      return Response.json({
        code: "ai_not_configured",
        reply: "AI এখনো চালু হয়নি। Admin-কে GROQ_API_KEY বসাতে হবে, তারপর এখানেই কাজ করবে।",
      });
    }
    const limited = await checkRateLimit(req, "ai-chat", String(user._id), 30, 3600);
    if (!limited.ok) return rateLimitResponse(limited.retryAfter);
    const body = await req.json().catch(() => ({}));
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 4000) : "";
    if (!message) return jsonError("Write a question first.");
    const history = Array.isArray(body.history) ? body.history.slice(-6) : [];
    const messages = [
      {
        role: "system",
        content: "You are a friendly study tutor inside Goal Tracker. Answer in the same language as the student (Bangla script if they write Bangla, English if they write English). Explain simply with small examples, keep answers focused and not too long, and encourage the student. For summaries and flashcards use clear short lines.",
      },
      ...history
        .filter((m) => m && typeof m.text === "string")
        .map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: m.text.slice(0, 2000) })),
      { role: "user", content: message },
    ];
    const base = (process.env.AI_BASE_URL || "https://api.groq.com/openai/v1").replace(/\/$/, "");
    const model = process.env.AI_MODEL || "openai/gpt-oss-20b";
    const controller = new globalThis.AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    let res;
    try {
      res = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({ model, messages, temperature: 0.6, max_tokens: 900 }),
        signal: controller.signal,
      });
    } catch {
      return Response.json({ reply: bn ? "AI-এর সাথে যোগাযোগ হয়নি, একটু পরে আবার চেষ্টা করুন।" : "Could not reach AI, please try again shortly." });
    } finally { clearTimeout(timer); }
    if (!res.ok) {
      return Response.json({ reply: "AI এখন উত্তর দিতে পারছে না, একটু পরে আবার চেষ্টা করুন।" });
    }
    const out = await res.json().catch(() => ({}));
    const reply = out?.choices?.[0]?.message?.content?.trim();
    return Response.json({ reply: reply || "উত্তর আসেনি, আবার চেষ্টা করুন।" });
  } catch (e) { return serverError(e, "AI is not available right now. Please try again."); }
}
