import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Goal from "@/models/Goal";
import { getCurrentUser, jsonError, publicUser, publicPreferences, clearAuthCookie, serverError } from "@/lib/auth";
import { validateAvatarUrl } from "@/lib/avatar";
import { checkRateLimit, rateLimitResponse } from "@/lib/ratelimit";
import { goalProgress, weekRange, dateStr } from "@/lib/stats";

export async function GET() {
  try {
    const me = await getCurrentUser();
    if (!me) return jsonError("Please log in first.", 401);
    const limited = await checkRateLimit(req, "account-delete", String(me._id), 5, 3600);
    if (!limited.ok) return rateLimitResponse(limited.retryAfter);
    await connectDB();
    const goals = await Goal.find({ user: me._id }).lean();
    const restDays = publicPreferences(me).restDays;
    const week = weekRange(0, dateStr());
    let totalMinutes = 0;
    let weekMinutes = 0;
    let activeDays = 0;
    const weekdayMinutes = [0, 0, 0, 0, 0, 0, 0]; // Sunday first
    const goalStats = goals.map((g) => {
      let gTotal = 0, gWeek = 0;
      for (const d of g.days || []) {
        const m = d.totalMinutes || 0;
        gTotal += m; totalMinutes += m;
        if (d.date >= week.from && d.date <= week.to) { gWeek += m; weekMinutes += m; }
        if (m > 0) activeDays += 1;
        const wd = new Date(d.date + "T12:00:00").getDay();
        if (wd >= 0 && wd <= 6) weekdayMinutes[wd] += m;
      }
      return {
        id: String(g._id), title: g.title, icon: g.icon || "🎯",
        endDate: g.endDate || "", archived: Boolean(g.archived),
        totalMinutes: gTotal, weekMinutes: gWeek,
        progress: goalProgress(g, restDays),
      };
    });
    return Response.json({
      user: publicUser(me),
      stats: {
        goalCount: goals.length,
        totalHours: Math.round((totalMinutes / 60) * 10) / 10,
        hoursThisWeek: Math.round((weekMinutes / 60) * 10) / 10,
        activeDays,
        weekdayMinutes,
        goals: goalStats,
      },
    });
  } catch (e) { return serverError(e, "Could not load your account. Please try again."); }
}

export async function PATCH(req) {
  try {
    const me = await getCurrentUser();
    if (!me) return jsonError("Please log in first.", 401);
    const body = await req.json().catch(() => ({}));
    if (body.name !== undefined) {
      const name = typeof body.name === "string" ? body.name.trim() : "";
      if (!name) return jsonError("Name cannot be empty.");
      if (name.length > 100) return jsonError("Name is too long.");
      me.name = name;
    }
    const avatarInput = body.avatarUrl !== undefined ? body.avatarUrl : body.avatar;
    if (avatarInput !== undefined) {
      const limit = await checkRateLimit(req, "profile-photo", me.email, 30, 15 * 60);
      if (!limit.ok) return rateLimitResponse(limit.retryAfter);
      const checked = validateAvatarUrl(avatarInput);
      if (!checked.ok) return jsonError(checked.error);
      me.avatar = checked.value;
    }
    if (body.preferences !== undefined) {
      const prefs = body.preferences;
      if (!prefs || typeof prefs !== "object" || Array.isArray(prefs)) {
        return jsonError("Preferences are not valid.");
      }
      const next = publicPreferences(me);
      if (prefs.reminderEnabled !== undefined) {
        if (typeof prefs.reminderEnabled !== "boolean") return jsonError("reminderEnabled must be true or false.");
        next.reminderEnabled = prefs.reminderEnabled;
      }
      if (prefs.weeklyReportEnabled !== undefined) {
        if (typeof prefs.weeklyReportEnabled !== "boolean") return jsonError("weeklyReportEnabled must be true or false.");
        next.weeklyReportEnabled = prefs.weeklyReportEnabled;
      }
      if (prefs.reminderTime !== undefined) {
        if (typeof prefs.reminderTime !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(prefs.reminderTime)) {
          return jsonError("Reminder time must be in HH:MM format.");
        }
        next.reminderTime = "20:00";
      }
      if (prefs.timezone !== undefined) {
        const timezone = typeof prefs.timezone === "string" ? prefs.timezone.trim() : "";
        if (!timezone || timezone.length > 64) return jsonError("Timezone is not valid.");
        try {
          new Intl.DateTimeFormat("en-US", { timeZone: timezone });
        } catch {
          return jsonError("Timezone is not valid.");
        }
        next.timezone = timezone;
      }
      if (prefs.restDays !== undefined) {
        if (!Array.isArray(prefs.restDays) || prefs.restDays.length > 7
          || prefs.restDays.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) {
          return jsonError("Rest days must be whole numbers from 0 to 6.");
        }
        next.restDays = [...new Set(prefs.restDays)].sort((a, b) => a - b);
      }
      me.preferences = next;
      me.markModified("preferences");
    }
    await me.save();
    return Response.json({ user: publicUser(me) });
  } catch (e) { return serverError(e, "Could not update your account. Please try again."); }
}

export async function DELETE(req) {
  try {
    const me = await getCurrentUser();
    if (!me) return jsonError("Please log in first.", 401);
    const body = await req.json().catch(() => ({}));
    if (me.passwordHash) {
      if (!body.password) return jsonError("Enter your password to delete your account.");
      if (!(await bcrypt.compare(body.password, me.passwordHash))) return jsonError("Password is wrong. Account was not deleted.", 401);
    } else if (body.confirm !== "DELETE") {
      return jsonError("Type DELETE to confirm deleting your account.");
    }
    await connectDB();
    const deletedGoals = await Goal.deleteMany({ user: me._id });
    await User.deleteOne({ _id: me._id });
    await clearAuthCookie();
    return Response.json({ ok: true, deletedGoals: deletedGoals.deletedCount || 0 });
  } catch (e) { return serverError(e, "Could not delete your account. Please try again."); }
}
