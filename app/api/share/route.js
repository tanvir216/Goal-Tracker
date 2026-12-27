import crypto from "crypto";
import { getCurrentUser, jsonError, publicUser, serverError } from "@/lib/auth";
import { checkRateLimit, rateLimitResponse } from "@/lib/ratelimit";

function hashShareToken(token) {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in first.", 401);
    return Response.json({ shareEnabled: !!user.shareEnabled });
  } catch (e) { return serverError(e, "Could not load share settings. Please try again."); }
}

export async function POST(req) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in first.", 401);
    const body = await req.json().catch(() => ({}));
    const limited = await checkRateLimit(req, "share-update", String(user?._id || me?._id || ""), 20, 3600);
    if (!limited.ok) return rateLimitResponse(limited.retryAfter);
    if (body.action === "enable") {
      const token = crypto.randomBytes(32).toString("base64url");
      user.shareTokenHash = hashShareToken(token);
      user.shareEnabled = true;
      user.shareExpiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
      await user.save();
      return Response.json({
        shareEnabled: true,
        sharePath: `/share/${token}`,
        user: publicUser(user),
      });
    }
    if (body.action === "disable") {
      user.shareTokenHash = "";
      user.shareEnabled = false;
      user.shareExpiresAt = null;
      await user.save();
      return Response.json({ shareEnabled: false, sharePath: null, user: publicUser(user) });
    }
    return jsonError("Action must be enable or disable.");
  } catch (e) { return serverError(e, "Could not update share settings. Please try again."); }
}
