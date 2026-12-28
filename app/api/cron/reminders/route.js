import crypto from "crypto";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Goal from "@/models/Goal";
import { jsonError, publicPreferences, serverError } from "@/lib/auth";
import {
  isMailConfigured,
  sendReminderEmail,
  sendWeeklyReportEmail,
} from "@/lib/mailer";

function localParts(timezone, now) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type) => parts.find((p) => p.type === type)?.value || "";
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const weekdays = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    date,
    weekday: weekdays[get("weekday")] ?? 0,
    hour: Number(get("hour")) % 24,
    minute: Number(get("minute")) || 0,
  };
}

function addDays(dateStr, n) {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function isoWeekKey(dateStr) {
  const d = new Date(`${dateStr}T12:00:00Z`);
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day + 3);
  const firstThursday = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const firstDay = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDay + 3);
  const week = 1 + Math.round((d - firstThursday) / (7 * 86400000));
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

function authorized(req, secret) {
  const header = req.headers.get("authorization") || "";
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(header);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function GET(req) {
  try {
    const secret = process.env.CRON_SECRET;
    if (!secret) return jsonError("Cron is not configured.", 503);
    if (!authorized(req, secret)) return jsonError("Unauthorized.", 401);
    if (!isMailConfigured()) {
      return Response.json({
        ok: true,
        mailConfigured: false,
        checked: 0,
        remindersSent: 0,
        weeklyReportsSent: 0,
        skipped: 0,
      });
    }
    await connectDB();
    const users = await User.find({
      disabled: { $ne: true },
      emailVerified: { $ne: false },
      $or: [
        { "preferences.reminderEnabled": true },
        { "preferences.weeklyReportEnabled": true },
      ],
    });
    const now = new Date();
    let remindersSent = 0;
    let weeklyReportsSent = 0;
    let skipped = 0;
    for (const user of users) {
      try {
        const prefs = publicPreferences(user);
        let local;
        try {
          local = localParts(prefs.timezone, now);
        } catch {
          local = localParts("Asia/Dhaka", now);
        }
        const reminderHour = 20; // দিনে একবার cron: 14:00 UTC = রাত ৮টা ঢাকা
        const wantReminder =
          prefs.reminderEnabled &&
          local.hour === reminderHour &&
          user.lastReminderDate !== local.date &&
          !prefs.restDays.includes(local.weekday);
        const weekKey = isoWeekKey(local.date);
        const wantWeekly =
          prefs.weeklyReportEnabled &&
          local.weekday === 0 &&
          local.hour === reminderHour &&
          user.lastWeeklyReportWeek !== weekKey;
        if (!wantReminder && !wantWeekly) {
          skipped++;
          continue;
        }
        const goals = await Goal.find({
          user: user._id,
          archived: { $ne: true },
        }).lean();
        let changed = false;
        if (wantReminder) {
          const lines = [];
          for (const goal of goals) {
            const blockIds = new Set(
              (goal.blocks || []).map((b) => String(b.id)),
            );
            const day = (goal.days || []).find((d) => d.date === local.date);
            const doneCount = (day?.done || []).filter((id) =>
              blockIds.has(String(id)),
            ).length;
            const minutes = day?.totalMinutes || 0;
            if (blockIds.size && doneCount >= blockIds.size) continue;
            if (!blockIds.size && minutes > 0) continue;
            lines.push(
              `• ${goal.icon || "🎯"} ${goal.title} — ${doneCount}/${blockIds.size} tasks done (${minutes}/${goal.dailyTargetMinutes || 0} min)`,
            );
          }
          if (!lines.length) {
            user.lastReminderDate = local.date;
            changed = true;
            skipped++;
          } else if (
            await sendReminderEmail({
              email: user.email,
              name: user.name,
              goalsSummary: lines.join("\n"),
            })
          ) {
            user.lastReminderDate = local.date;
            changed = true;
            remindersSent++;
          }
        }
        if (wantWeekly) {
          const from = addDays(local.date, -7);
          const to = addDays(local.date, -1);
          const lines = [];
          let total = 0;
          for (const goal of goals) {
            const minutes = (goal.days || [])
              .filter((d) => d.date >= from && d.date <= to)
              .reduce((sum, d) => sum + (d.totalMinutes || 0), 0);
            total += minutes;
            lines.push(
              `• ${goal.icon || "🎯"} ${goal.title} — ${minutes} min (${(minutes / 60).toFixed(1)} hours)`,
            );
          }
          const reportText = lines.length
            ? [
                ...lines,
                "",
                `Total: ${total} min (${(total / 60).toFixed(1)} hours) from ${from} to ${to}.`,
              ].join("\n")
            : `No active goals from ${from} to ${to}.`;
          if (
            await sendWeeklyReportEmail({
              email: user.email,
              name: user.name,
              reportText,
            })
          ) {
            user.lastWeeklyReportWeek = weekKey;
            changed = true;
            weeklyReportsSent++;
          }
        }
        if (changed) await user.save();
      } catch (error) {
        console.error("Cron reminder failed for one user:", error);
        skipped++;
      }
    }
    return Response.json({
      ok: true,
      mailConfigured: true,
      checked: users.length,
      remindersSent,
      weeklyReportsSent,
      skipped,
    });
  } catch (e) {
    return serverError(e, "Cron run failed.");
  }
}
