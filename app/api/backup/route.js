import { connectDB } from "@/lib/db";
import Goal from "@/models/Goal";
import { getCurrentUser, jsonError } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Please log in first.", 401);
  await connectDB();
  const goals = await Goal.find({ user: user._id }).lean();
  return Response.json({ app: "goal-tracker", version: 1, exportedAt: new Date().toISOString(), goals });
}

// Import merges: existing goals are never deleted. A goal whose title already
// exists is skipped unless it has new day entries, which are merged by date.
export async function POST(req) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Please log in first.", 401);
  const body = await req.json();
  const incoming = Array.isArray(body.goals) ? body.goals : null;
  if (!incoming) return jsonError("Backup file is not valid.");
  await connectDB();
  let created = 0, merged = 0, skipped = 0;
  for (const g of incoming) {
    if (!g?.title) { skipped++; continue; }
    const existing = await Goal.findOne({ user: user._id, title: g.title });
    if (!existing) {
      await Goal.create({
        user: user._id, title: g.title, category: g.category || "custom", description: g.description || "",
        color: g.color || "#059669", icon: g.icon || "🎯", startDate: g.startDate || "", endDate: g.endDate || "",
        dailyTargetMinutes: g.dailyTargetMinutes || 120, blocks: g.blocks || [], days: g.days || [],
        milestones: g.milestones || [], ielts: g.ielts || null,
      });
      created++;
    } else {
      const byDate = new Map((existing.days || []).map((d) => [d.date, d]));
      let changed = false;
      for (const d of g.days || []) {
        if (!byDate.has(d.date)) { existing.days.push(d); changed = true; }
      }
      if (changed) { await existing.save(); merged++; } else skipped++;
    }
  }
  const goals = await Goal.find({ user: user._id }).sort({ createdAt: 1 }).lean();
  return Response.json({ ok: true, created, merged, skipped, goals });
}
