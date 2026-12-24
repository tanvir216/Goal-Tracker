import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Goal from "@/models/Goal";
import { getCurrentUser, jsonError, publicUser } from "@/lib/auth";

function dateStr(d) {
  return d.toISOString().slice(0, 10);
}

export async function GET() {
  const me = await getCurrentUser();
  if (!me) return jsonError("Please log in first.", 401);
  if (me.role !== "admin") return jsonError("Admin only.", 403);
  await connectDB();
  const users = await User.find().sort({ createdAt: 1 }).lean();
  const goals = await Goal.find().select("user days").lean();

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const weekFrom = dateStr(weekAgo);

  const goalCount = {};
  const weekMinutes = {};
  let totalWeekMinutes = 0;
  for (const g of goals) {
    const uid = String(g.user);
    goalCount[uid] = (goalCount[uid] || 0) + 1;
    for (const d of g.days || []) {
      if (d.date >= weekFrom) {
        const m = d.totalMinutes || 0;
        weekMinutes[uid] = (weekMinutes[uid] || 0) + m;
        totalWeekMinutes += m;
      }
    }
  }

  const activeSince = (u, since) => {
    const last = u.lastActiveAt || u.lastLoginAt;
    return last ? new Date(last) >= since : false;
  };

  return Response.json({
    users: users.map((u) => ({
      ...publicUser(u),
      goalCount: goalCount[String(u._id)] || 0,
      hoursThisWeek: Math.round(((weekMinutes[String(u._id)] || 0) / 60) * 10) / 10,
      activeToday: activeSince(u, todayStart),
      activeThisWeek: activeSince(u, weekAgo),
    })),
    stats: {
      totalUsers: users.length,
      admins: users.filter((u) => u.role === "admin").length,
      disabledUsers: users.filter((u) => u.disabled).length,
      activeToday: users.filter((u) => activeSince(u, todayStart)).length,
      activeThisWeek: users.filter((u) => activeSince(u, weekAgo)).length,
      newUsersThisWeek: users.filter((u) => u.createdAt && new Date(u.createdAt) >= weekAgo).length,
      totalGoals: goals.length,
      hoursThisWeek: Math.round((totalWeekMinutes / 60) * 10) / 10,
    },
  });
}
