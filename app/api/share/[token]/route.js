import crypto from "crypto";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Goal from "@/models/Goal";
import { jsonError, publicPreferences, serverError } from "@/lib/auth";

function dateInTimezone(timezone, date = new Date()) {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function addDays(dateStr, n) {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function dayMinutes(day, blockIds) {
  const minutes = day.minutes && typeof day.minutes === "object" ? day.minutes : {};
  let total = 0;
  let found = false;
  for (const id of blockIds) {
    if (minutes[id] !== undefined) {
      total += Number(minutes[id]) || 0;
      found = true;
    }
  }
  if (!found && !Object.keys(minutes).length) return Number(day.totalMinutes) || 0;
  return total;
}

function summarizeGoal(goal, today, weekFrom) {
  const blockIds = (goal.blocks || []).map((b) => String(b.id));
  const blockSet = new Set(blockIds);
  const days = [...(goal.days || [])]
    .filter((d) => d && typeof d.date === "string")
    .sort((a, b) => a.date.localeCompare(b.date));
  let totalMinutes = 0;
  let weekMinutes = 0;
  let activeDays = 0;
  let doneTicks = 0;
  const byDate = new Map();
  const daysSummary = days.map((day) => {
    const doneCount = (day.done || []).filter((id) => blockSet.has(String(id))).length;
    const minutes = dayMinutes(day, blockIds);
    totalMinutes += minutes;
    if (day.date >= weekFrom && day.date <= today) weekMinutes += minutes;
    if (minutes > 0 || doneCount > 0) activeDays += 1;
    doneTicks += doneCount;
    byDate.set(day.date, minutes > 0 || doneCount > 0);
    return { date: day.date, doneCount, totalBlocks: blockIds.length, minutes };
  });
  let streak = 0;
  let cursor = byDate.get(today) ? today : addDays(today, -1);
  while (byDate.get(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  let progress = 0;
  if (goal.startDate && goal.endDate && blockIds.length) {
    const totalDays = Math.max(1, Math.round((new Date(goal.endDate) - new Date(goal.startDate)) / 86400000) + 1);
    progress = Math.min(100, Math.round((doneTicks / (totalDays * blockIds.length)) * 100));
  } else {
    progress = Math.min(100, activeDays * 2);
  }
  const recentDays = daysSummary.slice(-60);
  return {
    title: goal.title,
    icon: goal.icon || "🎯",
    color: goal.color || "#a8e61e",
    category: goal.category || "custom",
    startDate: goal.startDate || "",
    endDate: goal.endDate || "",
    archived: !!goal.archived,
    streak,
    totalMinutes,
    weekMinutes,
    progress,
    activeDays,
    doneTicks,
    totalBlocks: blockIds.length,
    topicsDone: (goal.topics || []).filter((t) => t.done).length,
    topicsTotal: (goal.topics || []).length,
    milestonesDone: (goal.milestones || []).filter((m) => m.done).length,
    milestonesTotal: (goal.milestones || []).length,
    days: recentDays,
    daysSummary: recentDays,
  };
}

export async function GET(req, { params }) {
  try {
    const { token } = await params;
    if (!token || token.length < 20 || token.length > 128 || !/^[A-Za-z0-9_-]+$/.test(token)) {
      return jsonError("This share link is not available.", 404);
    }
    await connectDB();
    const shareTokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({ shareTokenHash, shareEnabled: true, disabled: { $ne: true } })
      .select("name preferences shareEnabled")
      .lean();
    if (!user) return jsonError("This share link is not available.", 404);
    const timezone = publicPreferences(user).timezone;
    const today = dateInTimezone(timezone);
    const weekFrom = addDays(today, -6);
    const goals = await Goal.find({ user: user._id }).sort({ createdAt: 1 }).lean();
    const summaries = goals.map((goal) => summarizeGoal(goal, today, weekFrom));
    const activeDates = new Set();
    for (const goal of summaries) {
      for (const day of goal.daysSummary) {
        if (day.minutes > 0 || day.doneCount > 0) activeDates.add(day.date);
      }
    }
    let streak = 0;
    let cursor = activeDates.has(today) ? today : addDays(today, -1);
    while (activeDates.has(cursor)) {
      streak += 1;
      cursor = addDays(cursor, -1);
    }
    return Response.json({
      name: String(user.name || "").trim().split(/\s+/)[0] || "Goal Tracker user",
      shareEnabled: true,
      streak,
      totalMinutes: summaries.reduce((sum, g) => sum + g.totalMinutes, 0),
      weekMinutes: summaries.reduce((sum, g) => sum + g.weekMinutes, 0),
      goals: summaries,
    });
  } catch (e) { return serverError(e, "Could not load this share page. Please try again."); }
}
