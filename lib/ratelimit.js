import crypto from "crypto";
import { connectDB } from "./db";
import RateLimit from "@/models/RateLimit";
import { rateLimitFailureResult } from "./ratelimit-policy";

export function clientIp(req) {
  const forwarded = req?.headers?.get?.("x-forwarded-for") || "";
  const first = forwarded.split(",")[0]?.trim();
  if (first) return first;
  return req?.headers?.get?.("x-real-ip")?.trim() || "unknown";
}

export async function checkRateLimit(req, action, identifier, limit, windowSeconds) {
  try {
    await connectDB();
    const raw = `${action}:${clientIp(req)}:${String(identifier || "").trim().toLowerCase()}`;
    const key = crypto.createHash("sha256").update(raw).digest("hex");
    const now = new Date();
    const freshExpiry = new Date(now.getTime() + windowSeconds * 1000);
    const doc = await RateLimit.findOneAndUpdate(
      { key },
      [{
        $set: {
          count: { $cond: [{ $gt: ["$expiresAt", now] }, { $add: [{ $ifNull: ["$count", 0] }, 1] }, 1] },
          expiresAt: { $cond: [{ $gt: ["$expiresAt", now] }, "$expiresAt", freshExpiry] },
        },
      }],
      { upsert: true, new: true },
    );
    const count = doc?.count || 1;
    const retryAfter = Math.max(1, Math.ceil(((doc?.expiresAt ? new Date(doc.expiresAt).getTime() : freshExpiry.getTime()) - Date.now()) / 1000));
    if (count > limit) return { ok: false, retryAfter, remaining: 0 };
    return { ok: true, retryAfter: 0, remaining: Math.max(0, limit - count) };
  } catch (error) {
    const result = rateLimitFailureResult(action, limit);
    console.error(result.ok ? "Rate limit check failed, allowing request:" : "Rate limit check failed, blocking auth request:", error);
    return result;
  }
}

export function rateLimitResponse(retryAfter) {
  const wait = Math.max(1, Math.ceil(Number(retryAfter) || 60));
  return Response.json(
    { error: "Too many attempts. Please wait a while and try again.", retryAfter: wait },
    { status: 429, headers: { "Retry-After": String(wait) } },
  );
}
