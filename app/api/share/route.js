import crypto from "crypto";
import { getCurrentUser, jsonError, publicUser, serverError } from "@/lib/auth";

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
    if (body.action === "enable") {
      const token = crypto.randomBytes(32).toString("base64url");
      user.shareTokenHash = hashShareToken(token);
      user.shareEnabled = true;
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
      await user.save();
      return Response.json({ shareEnabled: false, sharePath: null, user: publicUser(user) });
    }
    return jsonError("Action must be enable or disable.");
  } catch (e) { return serverError(e, "Could not update share settings. Please try again."); }
}
