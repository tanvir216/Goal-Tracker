import { connectDB } from "@/lib/db";
import Goal from "@/models/Goal";
import { getCurrentUser, jsonError } from "@/lib/auth";
import { validateBlocks } from "@/lib/blocks";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Please log in first.", 401);
  await connectDB();
  const goals = await Goal.find({ user: user._id }).sort({ createdAt: 1 }).lean();
  return Response.json({ goals });
}

export async function POST(req) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Please log in first.", 401);
  const body = await req.json();
  if (!body.title?.trim()) return jsonError("Goal title is required.");
  const checked = validateBlocks(body.blocks || []);
  if (!checked.ok) return jsonError(checked.error);
  await connectDB();
  const goal = await Goal.create({
    user: user._id, title: body.title.trim(), category: body.category || "custom",
    description: body.description || "", color: body.color || "#a8e61e", icon: body.icon || "🎯",
    startDate: body.startDate || "", endDate: body.endDate || "",
    dailyTargetMinutes: checked.totalMinutes,
    blocks: checked.blocks, milestones: body.milestones || [], ielts: body.ielts || null, days: [],
  });
  return Response.json({ goal }, { status: 201 });
}
