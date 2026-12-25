import { connectDB } from "@/lib/db";
import Goal from "@/models/Goal";
import { getCurrentUser, jsonError } from "@/lib/auth";
import { validateBlocks } from "@/lib/blocks";

const ALLOWED = ["title","category","description","color","icon","startDate","endDate","dailyTargetMinutes","blocks","days","milestones","ielts","archived"];

export async function PUT(req, { params }) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Please log in first.", 401);
  const { id } = await params;
  const body = await req.json();
  let checked = null;
  if ("blocks" in body) {
    checked = validateBlocks(body.blocks);
    if (!checked.ok) return jsonError(checked.error);
  }
  await connectDB();
  const goal = await Goal.findOne({ _id: id, user: user._id });
  if (!goal) return jsonError("Goal not found.", 404);
  for (const key of ALLOWED) if (key in body) goal[key] = body[key];
  if (checked) {
    goal.blocks = checked.blocks;
    goal.dailyTargetMinutes = checked.totalMinutes;
  }
  goal.markModified("ielts");
  await goal.save();
  return Response.json({ goal });
}

export async function DELETE(req, { params }) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Please log in first.", 401);
  const { id } = await params;
  await connectDB();
  const deleted = await Goal.findOneAndDelete({ _id: id, user: user._id });
  if (!deleted) return jsonError("Goal not found.", 404);
  return Response.json({ ok: true });
}
