import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Goal from "@/models/Goal";
import { getCurrentUser, jsonError, publicUser, isAdminEmail } from "@/lib/auth";

async function requireAdmin() {
  const me = await getCurrentUser();
  if (!me) return { error: jsonError("Please log in first.", 401) };
  if (me.role !== "admin") return { error: jsonError("Admin only.", 403) };
  return { me };
}

export async function GET(req, { params }) {
  const { me, error } = await requireAdmin();
  if (error) return error;
  const { id } = await params;
  await connectDB();
  const user = await User.findById(id).lean();
  if (!user) return jsonError("User not found.", 404);
  const goals = await Goal.find({ user: id }).sort({ createdAt: 1 }).lean();
  const weekFrom = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const summary = goals.map((g) => {
    const days = g.days || [];
    return {
      id: String(g._id), title: g.title, icon: g.icon, category: g.category,
      startDate: g.startDate || "", endDate: g.endDate || "",
      dailyTargetMinutes: g.dailyTargetMinutes,
      totalMinutes: days.reduce((s, d) => s + (d.totalMinutes || 0), 0),
      minutesThisWeek: days.filter((d) => d.date >= weekFrom).reduce((s, d) => s + (d.totalMinutes || 0), 0),
      activeDays: days.filter((d) => (d.totalMinutes || 0) > 0).length,
      milestonesDone: (g.milestones || []).filter((m) => m.done).length,
      milestonesTotal: (g.milestones || []).length,
      lastDay: days.length ? days[days.length - 1].date : "",
    };
  });
  return Response.json({ user: publicUser(user), goals: summary });
}

export async function PATCH(req, { params }) {
  const { me, error } = await requireAdmin();
  if (error) return error;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  await connectDB();
  const user = await User.findById(id);
  if (!user) return jsonError("User not found.", 404);
  const isSelf = String(me._id) === id;
  const protectedAdmin = isAdminEmail(user.email);

  if ("role" in body) {
    if (!["user", "admin"].includes(body.role)) return jsonError("Role must be user or admin.");
    if (isSelf && body.role !== "admin") return jsonError("You cannot remove your own admin role.");
    if (protectedAdmin && body.role !== "admin") return jsonError("This email is in ADMIN_EMAILS, so it always stays admin.");
    user.role = body.role;
  }
  if ("disabled" in body) {
    if (typeof body.disabled !== "boolean") return jsonError("disabled must be true or false.");
    if (isSelf && body.disabled) return jsonError("You cannot disable your own account.");
    if (protectedAdmin && body.disabled) return jsonError("This email is in ADMIN_EMAILS, so it cannot be disabled.");
    user.disabled = body.disabled;
  }
  if (!("role" in body) && !("disabled" in body)) return jsonError("Nothing to update.");
  await user.save();
  return Response.json({ user: publicUser(user) });
}

export async function DELETE(req, { params }) {
  const { me, error } = await requireAdmin();
  if (error) return error;
  const { id } = await params;
  if (String(me._id) === id) return jsonError("You cannot delete your own account from the admin panel. Use Settings instead.");
  await connectDB();
  const user = await User.findById(id);
  if (!user) return jsonError("User not found.", 404);
  if (isAdminEmail(user.email)) return jsonError("This email is in ADMIN_EMAILS, so it cannot be deleted here.");
  const deletedGoals = await Goal.deleteMany({ user: id });
  await User.deleteOne({ _id: id });
  return Response.json({ ok: true, deletedGoals: deletedGoals.deletedCount || 0 });
}
