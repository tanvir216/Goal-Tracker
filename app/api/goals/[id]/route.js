import { connectDB } from "@/lib/db";
import Goal from "@/models/Goal";
import { getCurrentUser, jsonError, serverError } from "@/lib/auth";
import { validateBlocks } from "@/lib/blocks";
import { sanitizeDays, sanitizeMilestones, sanitizeTopics, sanitizeIelts, sanitizeTombstones } from "@/lib/merge";

const ALLOWED = ["title", "category", "description", "color", "icon", "startDate", "endDate",
  "dailyTargetMinutes", "blocks", "days", "milestones", "topics", "ielts", "archived", "removedBlocks", "unticked"];
const ID_RE = /^[a-f\d]{24}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function PUT(req, { params }) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in first.", 401);
    const { id } = await params;
    if (!ID_RE.test(id)) return jsonError("Goal not found.", 404);
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) return jsonError("Goal data is not valid.");
    let checked = null;
    if ("blocks" in body) {
      checked = validateBlocks(body.blocks);
      if (!checked.ok) return jsonError(checked.error);
    }
    let days = null;
    if ("days" in body) {
      days = sanitizeDays(body.days);
      if (!days.ok) return jsonError(days.error);
    }
    let milestones = null;
    if ("milestones" in body) {
      milestones = sanitizeMilestones(body.milestones);
      if (!milestones.ok) return jsonError(milestones.error);
    }
    let topics = null;
    if ("topics" in body) {
      topics = sanitizeTopics(body.topics);
      if (!topics.ok) return jsonError(topics.error);
    }
    let ielts = null;
    if ("ielts" in body) {
      ielts = sanitizeIelts(body.ielts);
      if (!ielts.ok) return jsonError(ielts.error);
    }
    if ("title" in body && (typeof body.title !== "string" || !body.title.trim())) {
      return jsonError("Goal title is required.");
    }
    await connectDB();
    const goal = await Goal.findOne({ _id: id, user: user._id });
    if (!goal) return jsonError("Goal not found.", 404);
    if (body._baseUpdatedAt !== undefined && body._baseUpdatedAt !== null && body._baseUpdatedAt !== "") {
      const current = goal.updatedAt ? new Date(goal.updatedAt).toISOString() : "";
      if (String(body._baseUpdatedAt) !== current) {
        return Response.json(
          { error: "This goal was changed on another device. Your changes were merged with the latest version.", goal },
          { status: 409 },
        );
      }
    }
    for (const key of ALLOWED) {
      if (!(key in body)) continue;
      if (key === "blocks" || key === "days" || key === "milestones" || key === "topics" || key === "ielts" || key === "removedBlocks" || key === "unticked") continue;
      if (key === "title") goal.title = body.title.trim().slice(0, 200);
      else if (key === "category") goal.category = String(body.category || "custom").slice(0, 60);
      else if (key === "description") goal.description = String(body.description || "").slice(0, 2000);
      else if (key === "color") goal.color = String(body.color || "#FFB25E").slice(0, 30);
      else if (key === "icon") goal.icon = String(body.icon || "🎯").slice(0, 16);
      else if (key === "startDate") goal.startDate = DATE_RE.test(body.startDate || "") ? body.startDate : "";
      else if (key === "endDate") goal.endDate = DATE_RE.test(body.endDate || "") ? body.endDate : "";
      else if (key === "dailyTargetMinutes") {
        const value = Number(body.dailyTargetMinutes);
        if (Number.isFinite(value)) goal.dailyTargetMinutes = Math.min(1440, Math.max(0, Math.round(value)));
      } else if (key === "archived") goal.archived = !!body.archived;
    }
    if (checked) {
      goal.blocks = checked.blocks;
      goal.dailyTargetMinutes = checked.totalMinutes;
    }
    if (days) goal.days = days.days;
    if ("removedBlocks" in body || "unticked" in body) {
      const tomb = sanitizeTombstones(body.removedBlocks, body.unticked);
      goal.removedBlocks = tomb.removedBlocks;
      goal.unticked = tomb.unticked;
    }
    if (milestones) goal.milestones = milestones.milestones;
    if (topics) goal.topics = topics.topics;
    if (ielts) {
      goal.ielts = ielts.ielts;
      goal.markModified("ielts");
    }
    await goal.save();
    return Response.json({ goal });
  } catch (e) { return serverError(e, "Could not save the goal. Please try again."); }
}

export async function DELETE(req, { params }) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in first.", 401);
    const { id } = await params;
    if (!ID_RE.test(id)) return jsonError("Goal not found.", 404);
    await connectDB();
    const deleted = await Goal.findOneAndDelete({ _id: id, user: user._id });
    if (!deleted) return jsonError("Goal not found.", 404);
    return Response.json({ ok: true });
  } catch (e) { return serverError(e, "Could not delete the goal. Please try again."); }
}
