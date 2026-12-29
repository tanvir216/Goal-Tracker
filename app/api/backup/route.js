import { connectDB } from "@/lib/db";
import Goal from "@/models/Goal";
import Student from "@/models/Student";
import { sanitizeStudent, EMPTY_STUDENT } from "@/lib/student";
import { getCurrentUser, jsonError, serverError } from "@/lib/auth";
import {
  mergeDays, mergeMilestones, mergeTopics, mergeIelts,
  sanitizeDays, sanitizeMilestones, sanitizeTopics, sanitizeIelts,
} from "@/lib/merge";
import { checkRateLimit, rateLimitResponse } from "@/lib/ratelimit";

const MAX_GOALS = 50;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const cap = (v, max, fallback = "") => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : fallback);

function cleanBlocks(blocks) {
  if (!Array.isArray(blocks)) return [];
  const seen = new Set();
  const clean = [];
  for (const block of blocks.slice(0, 20)) {
    const id = typeof block?.id === "string" ? block.id.trim().slice(0, 100) : "";
    const title = typeof block?.title === "string" ? block.title.trim().slice(0, 80) : "";
    const minutes = Math.round(Number(block?.minutes));
    if (!id || !title || seen.has(id)) continue;
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 600) continue;
    seen.add(id);
    clean.push({ id, title, minutes });
  }
  return clean;
}

function cleanIncoming(g) {
  const days = sanitizeDays(Array.isArray(g.days) ? g.days : []);
  const milestones = sanitizeMilestones(Array.isArray(g.milestones) ? g.milestones : []);
  const topics = sanitizeTopics(Array.isArray(g.topics) ? g.topics : []);
  const ielts = sanitizeIelts(g.ielts ?? null);
  if (!days.ok || !milestones.ok || !topics.ok || !ielts.ok) return null;
  return {
    title: cap(g.title, 200),
    category: cap(g.category, 60, "custom"),
    description: cap(g.description, 2000),
    color: cap(g.color, 30, "#FFB25E"),
    icon: cap(g.icon, 16, "🎯"),
    startDate: DATE_RE.test(g.startDate || "") ? g.startDate : "",
    endDate: DATE_RE.test(g.endDate || "") ? g.endDate : "",
    dailyTargetMinutes: Math.min(1440, Math.max(0, Math.round(Number(g.dailyTargetMinutes) || 120))),
    blocks: cleanBlocks(g.blocks),
    days: days.days,
    milestones: milestones.milestones,
    topics: topics.topics,
    ielts: ielts.ielts,
    archived: !!g.archived,
  };
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in first.", 401);
    await connectDB();
    const goals = await Goal.find({ user: user._id }).lean();
    const studentDoc = await Student.findOne({ user: user._id }).lean();
    return Response.json({ app: "goal-tracker", version: 3, exportedAt: new Date().toISOString(), goals, student: studentDoc ? sanitizeStudent(studentDoc) : EMPTY_STUDENT });
  } catch (e) { return serverError(e, "Could not export your backup. Please try again."); }
}

export async function POST(req) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in first.", 401);
    const body = await req.json().catch(() => null);
    const limited = await checkRateLimit(req, "backup-restore", String(user._id), 10, 3600);
    if (!limited.ok) return rateLimitResponse(limited.retryAfter);
    const incoming = Array.isArray(body?.goals) ? body.goals : null;
    if (!incoming) return jsonError("Backup file is not valid.");
    if (incoming.length > MAX_GOALS) return jsonError(`Backup file has too many goals (max ${MAX_GOALS}).`);
    await connectDB();
    let created = 0;
    let merged = 0;
    let skipped = 0;
    for (const raw of incoming) {
      if (!raw || typeof raw !== "object" || !cap(raw.title, 200)) { skipped++; continue; }
      const g = cleanIncoming(raw);
      if (!g) { skipped++; continue; }
      const existing = await Goal.findOne({ user: user._id, title: g.title });
      if (!existing) {
        await Goal.create({ user: user._id, ...g });
        created++;
        continue;
      }
      const before = existing.toObject();
      const existingBlocks = cleanBlocks(before.blocks);
      const blockIds = new Set(existingBlocks.map((b) => b.id));
      const blocks = [...existingBlocks];
      for (const block of g.blocks) {
        if (!blockIds.has(block.id) && blocks.length < 20) {
          blocks.push(block);
          blockIds.add(block.id);
        }
      }
      const next = {
        blocks,
        days: mergeDays(g.days, sanitizeDays(before.days || []).days || []),
        milestones: mergeMilestones(g.milestones, before.milestones || []),
        topics: mergeTopics(g.topics, before.topics || []),
        ielts: mergeIelts(g.ielts, before.ielts || null),
        archived: !!before.archived || g.archived,
      };
      const current = {
        blocks: existingBlocks,
        days: mergeDays([], sanitizeDays(before.days || []).days || []),
        milestones: mergeMilestones([], before.milestones || []),
        topics: mergeTopics([], before.topics || []),
        ielts: mergeIelts(null, before.ielts || null),
        archived: !!before.archived,
      };
      if (JSON.stringify(next) === JSON.stringify(current)) {
        skipped++;
        continue;
      }
      existing.blocks = next.blocks;
      existing.days = next.days;
      existing.milestones = next.milestones;
      existing.topics = next.topics;
      existing.ielts = next.ielts;
      existing.archived = next.archived;
      existing.markModified("ielts");
      await existing.save();
      merged++;
    }
    if (body.student && typeof body.student === "object") {
      const incomingStudent = sanitizeStudent(body.student);
      const existingDoc = await Student.findOne({ user: user._id }).lean();
      const current = existingDoc ? sanitizeStudent(existingDoc) : EMPTY_STUDENT;
      const mergeById = (cur, inc) => {
        const ids = new Set(cur.map((x) => x.id));
        return [...cur, ...inc.filter((x) => !ids.has(x.id))];
      };
      const mergedStudent = { ...current, academicProfile: { ...incomingStudent.academicProfile, ...Object.fromEntries(Object.entries(current.academicProfile).filter(([, v]) => v !== "" && v !== 0)) } };
      for (const key of ["notes", "classes", "assignments", "revisions", "flashcards", "courses", "semesters", "studySessions", "career", "devItems", "finance"]) {
        mergedStudent[key] = mergeById(current[key] || [], incomingStudent[key] || []);
      }
      mergedStudent.notificationsRead = [...new Set([...(current.notificationsRead || []), ...(incomingStudent.notificationsRead || [])])];
      await Student.findOneAndUpdate({ user: user._id }, { $set: sanitizeStudent(mergedStudent) }, { upsert: true });
    }
    const goals = await Goal.find({ user: user._id }).sort({ createdAt: 1 }).lean();
    return Response.json({ ok: true, created, merged, skipped, goals });
  } catch (e) { return serverError(e, "Could not restore the backup. Please try again."); }
}
