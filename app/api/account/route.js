import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Goal from "@/models/Goal";
import { getCurrentUser, jsonError, publicUser, clearAuthCookie } from "@/lib/auth";

export async function GET() {
  const me = await getCurrentUser();
  if (!me) return jsonError("Please log in first.", 401);
  await connectDB();
  const goals = await Goal.find({ user: me._id }).select("days").lean();
  const weekFrom = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  let totalMinutes = 0;
  let weekMinutes = 0;
  let activeDays = 0;
  for (const g of goals) {
    for (const d of g.days || []) {
      totalMinutes += d.totalMinutes || 0;
      if (d.date >= weekFrom) weekMinutes += d.totalMinutes || 0;
      if ((d.totalMinutes || 0) > 0) activeDays += 1;
    }
  }
  return Response.json({
    user: publicUser(me),
    stats: {
      goalCount: goals.length,
      totalHours: Math.round((totalMinutes / 60) * 10) / 10,
      hoursThisWeek: Math.round((weekMinutes / 60) * 10) / 10,
      activeDays,
    },
  });
}

export async function PATCH(req) {
  const me = await getCurrentUser();
  if (!me) return jsonError("Please log in first.", 401);
  const body = await req.json().catch(() => ({}));
  if (body.name !== undefined) {
    if (!String(body.name).trim()) return jsonError("Name cannot be empty.");
    me.name = String(body.name).trim();
  }
  await me.save();
  return Response.json({ user: publicUser(me) });
}

export async function DELETE(req) {
  const me = await getCurrentUser();
  if (!me) return jsonError("Please log in first.", 401);
  const body = await req.json().catch(() => ({}));
  if (me.passwordHash) {
    if (!body.password) return jsonError("Enter your password to delete your account.");
    if (!(await bcrypt.compare(body.password, me.passwordHash))) return jsonError("Password is wrong. Account was not deleted.", 401);
  } else if (body.confirm !== "DELETE") {
    return jsonError('Type DELETE to confirm deleting your account.');
  }
  await connectDB();
  const deletedGoals = await Goal.deleteMany({ user: me._id });
  await User.deleteOne({ _id: me._id });
  await clearAuthCookie();
  return Response.json({ ok: true, deletedGoals: deletedGoals.deletedCount || 0 });
}
