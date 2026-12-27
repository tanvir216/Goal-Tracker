import { connectDB } from "@/lib/db";
import Goal from "@/models/Goal";
import { getCurrentUser, jsonError, serverError } from "@/lib/auth";
import { validateBlocks } from "@/lib/blocks";
import { sanitizeMilestones, sanitizeTopics, sanitizeIelts } from "@/lib/merge";
import { checkRateLimit, rateLimitResponse } from "@/lib/ratelimit";

const cap = (v, max, fallback = "") => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : fallback);
const dateOrEmpty = (v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in first.", 401);
    await connectDB();
    const goals = await Goal.find({ user: user._id }).sort({ createdAt: 1 }).lean();
    return Response.json({ goals });
  } catch (e) { return serverError(e, "Could not load your goals. Please try again."); }
}

export async function POST(req) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in first.", 401);
    const body = await req.json().catch(() => ({}));
    if (!body.title?.trim()) return jsonError("Goal title is required.");
    const limited = await checkRateLimit(req, "goal-create", String(user?._id || me?._id || ""), 30, 3600);
    if (!limited.ok) return rateLimitResponse(limited.retryAfter);
    const checked = validateBlocks(body.blocks || []);
    if (!checked.ok) return jsonError(checked.error);
    const milestones = sanitizeMilestones(body.milestones || []);
    if (!milestones.ok) return jsonError(milestones.error);
    const topics = sanitizeTopics(body.topics || []);
    if (!topics.ok) return jsonError(topics.error);
    const ielts = sanitizeIelts(body.ielts ?? null);
    if (!ielts.ok) return jsonError(ielts.error);
    await connectDB();
    const goal = await Goal.create({
      user: user._id,
      title: body.title.trim().slice(0, 200),
      category: cap(body.category, 60, "custom"),
      description: cap(body.description, 2000),
      color: cap(body.color, 30, "#a8e61e"),
      icon: cap(body.icon, 16, "🎯"),
      startDate: dateOrEmpty(body.startDate),
      endDate: dateOrEmpty(body.endDate),
      dailyTargetMinutes: checked.totalMinutes,
      blocks: checked.blocks,
      milestones: milestones.milestones,
      topics: topics.topics,
      ielts: ielts.ielts,
      days: [],
      archived: !!body.archived,
    });
    return Response.json({ goal }, { status: 201 });
  } catch (e) { return serverError(e, "Could not create the goal. Please try again."); }
}
