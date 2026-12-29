// Student + life data: notes, routine, assignments, revisions, flashcards,
// academic centre, study planner, career, developer hub, finance.
// Pure helpers — sanitize everything before it reaches the database.
export const STUDENT_LIMITS = {
  notes: 300, classes: 100, assignments: 200, revisions: 200, flashcards: 500,
  courses: 100, semesters: 30, studySessions: 500, career: 200, devItems: 300, finance: 1000,
};
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const id = (v) => str(v, 64) || Math.random().toString(36).slice(2, 10);
const date = (v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
const time = (v) => (typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : "");
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
const num = (v, min, max, fb = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fb;
};
const int = (v, min, max, fb = 0) => Math.round(num(v, min, max, fb));
const oneOf = (v, allowed, fb) => (allowed.includes(v) ? v : fb);
const url = (v) => {
  const s = str(v, 500);
  return /^https?:\/\/[^\s]+$/i.test(s) ? s : "";
};

export const ASSIGNMENT_STATUS = ["pending", "in-progress", "done"];
export const CAREER_TYPES = ["job", "internship", "scholarship", "interview", "certification"];
export const CAREER_STATUS = ["saved", "applied", "interview", "offer", "rejected", "done"];
export const DEV_TYPES = ["dsa", "problem", "language", "project", "other"];
export const FINANCE_TYPES = ["income", "expense", "savings"];

export function sanitizeStudent(input) {
  if (!input || typeof input !== "object") input = {};
  const profile = input.academicProfile && typeof input.academicProfile === "object" ? input.academicProfile : {};
  return {
    notes: list(input.notes, STUDENT_LIMITS.notes)
      .filter((n) => n && typeof n === "object")
      .map((n) => ({
        id: id(n.id), title: str(n.title, 160) || "Note", body: str(n.body, 20000),
        subject: str(n.subject, 80), goalId: str(n.goalId, 64), pinned: !!n.pinned,
        updatedAt: Number.isFinite(n.updatedAt) ? n.updatedAt : Date.now(),
      })),
    classes: list(input.classes, STUDENT_LIMITS.classes)
      .filter((c) => c && typeof c === "object")
      .map((c) => ({
        id: id(c.id), subject: str(c.subject, 100) || "Class",
        day: Number.isInteger(c.day) && c.day >= 0 && c.day <= 6 ? c.day : 0,
        start: time(c.start), end: time(c.end), room: str(c.room, 60), teacher: str(c.teacher, 80),
      })),
    assignments: list(input.assignments, STUDENT_LIMITS.assignments)
      .filter((a) => a && typeof a === "object")
      .map((a) => {
        const status = oneOf(a.status, ASSIGNMENT_STATUS, a.done ? "done" : "pending");
        return {
          id: id(a.id), title: str(a.title, 200) || "Assignment", subject: str(a.subject, 80),
          course: str(a.course, 100), due: date(a.due), done: status === "done", status,
          priority: oneOf(a.priority, ["low", "normal", "high"], "normal"),
          link: url(a.link), archived: !!a.archived,
        };
      }),
    revisions: list(input.revisions, STUDENT_LIMITS.revisions)
      .filter((r) => r && typeof r === "object")
      .map((r) => ({
        id: id(r.id), topic: str(r.topic, 200) || "Revision", subject: str(r.subject, 80),
        stage: Number.isInteger(r.stage) && r.stage >= 0 && r.stage <= 3 ? r.stage : 0,
        due: date(r.due), done: !!r.done,
      })),
    flashcards: list(input.flashcards, STUDENT_LIMITS.flashcards)
      .filter((f) => f && typeof f === "object")
      .map((f) => ({
        id: id(f.id), subject: str(f.subject, 80),
        question: str(f.question, 1000), answer: str(f.answer, 2000),
        known: !!f.known,
      }))
      .filter((f) => f.question && f.answer),
    academicProfile: {
      university: str(profile.university, 160), department: str(profile.department, 160),
      semester: str(profile.semester, 60), targetCgpa: num(profile.targetCgpa, 0, 4, 0),
      attendanceTarget: int(profile.attendanceTarget, 1, 100, 75),
      github: url(profile.github), leetcode: url(profile.leetcode),
      monthlyBudget: num(profile.monthlyBudget, 0, 100000000, 0),
      dailyStudyTarget: int(profile.dailyStudyTarget, 0, 1440, 120),
    },
    courses: list(input.courses, STUDENT_LIMITS.courses)
      .filter((c) => c && typeof c === "object")
      .map((c) => ({
        id: id(c.id), name: str(c.name, 160) || "Course", code: str(c.code, 40),
        credit: num(c.credit, 0, 30, 3), teacher: str(c.teacher, 100),
        semester: str(c.semester, 60),
        totalClasses: int(c.totalClasses, 0, 1000), present: int(c.present, 0, 1000),
        gradePoint: num(c.gradePoint, 0, 4, 0),
      })),
    semesters: list(input.semesters, STUDENT_LIMITS.semesters)
      .filter((s) => s && typeof s === "object")
      .map((s) => ({
        id: id(s.id), name: str(s.name, 80) || "Semester",
        gpa: num(s.gpa, 0, 4, 0), credits: num(s.credits, 0, 500, 0),
      })),
    studySessions: list(input.studySessions, STUDENT_LIMITS.studySessions)
      .filter((s) => s && typeof s === "object")
      .map((s) => ({
        id: id(s.id), date: date(s.date), subject: str(s.subject, 100) || "Study",
        planned: int(s.planned, 0, 1440), actual: int(s.actual, 0, 1440),
        note: str(s.note, 300),
      }))
      .filter((s) => s.date),
    career: list(input.career, STUDENT_LIMITS.career)
      .filter((c) => c && typeof c === "object")
      .map((c) => ({
        id: id(c.id), type: oneOf(c.type, CAREER_TYPES, "job"),
        title: str(c.title, 200) || "Application", org: str(c.org, 160),
        deadline: date(c.deadline), status: oneOf(c.status, CAREER_STATUS, "saved"),
        link: url(c.link), note: str(c.note, 500),
      })),
    devItems: list(input.devItems, STUDENT_LIMITS.devItems)
      .filter((d) => d && typeof d === "object")
      .map((d) => ({
        id: id(d.id), type: oneOf(d.type, DEV_TYPES, "other"),
        title: str(d.title, 200) || "Item", link: url(d.link),
        progress: int(d.progress, 0, 100), done: !!d.done, note: str(d.note, 300),
      })),
    finance: list(input.finance, STUDENT_LIMITS.finance)
      .filter((f) => f && typeof f === "object")
      .map((f) => ({
        id: id(f.id), type: oneOf(f.type, FINANCE_TYPES, "expense"),
        title: str(f.title, 160) || "Entry", category: str(f.category, 80),
        amount: num(f.amount, 0, 100000000), date: date(f.date),
      }))
      .filter((f) => f.date && f.amount > 0),
    notificationsRead: list(input.notificationsRead, 200).map((v) => str(v, 120)).filter(Boolean),
  };
}

export const EMPTY_STUDENT = {
  notes: [], classes: [], assignments: [], revisions: [], flashcards: [],
  academicProfile: { university: "", department: "", semester: "", targetCgpa: 0, attendanceTarget: 75, github: "", leetcode: "", monthlyBudget: 0, dailyStudyTarget: 120 },
  courses: [], semesters: [], studySessions: [], career: [], devItems: [], finance: [], notificationsRead: [],
};

// ---- Academic helpers ----
export function attendanceInfo(course, target = 75) {
  const total = Math.max(0, course.totalClasses || 0);
  const present = Math.min(total, Math.max(0, course.present || 0));
  const pct = total ? Math.round((present / total) * 1000) / 10 : null;
  // Classes still to come are unknown, so "must attend" assumes the total
  // grows: how many of the next classes must be attended to reach target.
  let mustAttend = 0;
  if (pct !== null && pct < target && target < 100) {
    mustAttend = Math.ceil((target * total - 100 * present) / (100 - target));
  }
  let canMiss = 0;
  if (pct !== null && pct >= target && target > 0) {
    canMiss = Math.floor((100 * present - target * total) / target);
  }
  return { total, present, pct, mustAttend, canMiss, warning: pct !== null && pct < target };
}

export function cgpaInfo(semesters) {
  const rows = (semesters || []).filter((s) => s.credits > 0);
  const credits = rows.reduce((a, s) => a + s.credits, 0);
  const points = rows.reduce((a, s) => a + s.gpa * s.credits, 0);
  return { cgpa: credits ? Math.round((points / credits) * 100) / 100 : null, credits };
}

export function financeInfo(finance, month) {
  const rows = (finance || []).filter((f) => !month || f.date.startsWith(month));
  const sum = (type) => rows.filter((f) => f.type === type).reduce((a, f) => a + f.amount, 0);
  const income = sum("income"), expense = sum("expense"), savings = sum("savings");
  return { income, expense, savings, balance: income - expense - savings };
}

export function studyInfo(sessions, today) {
  const rows = sessions || [];
  const planned = rows.reduce((a, s) => a + s.planned, 0);
  const actual = rows.reduce((a, s) => a + s.actual, 0);
  const todayActual = rows.filter((s) => s.date === today).reduce((a, s) => a + s.actual, 0);
  return { planned, actual, todayActual };
}

// ---- Unified calendar + notifications + search (pure, testable) ----
export function calendarEvents(data, goals) {
  const events = [];
  for (const a of data.assignments || []) {
    if (a.due && !a.archived) events.push({ date: a.due, kind: "assignment", title: a.title, id: `a-${a.id}` });
  }
  for (const c of data.career || []) {
    if (c.deadline) events.push({ date: c.deadline, kind: "career", title: `${c.title}${c.org ? ` · ${c.org}` : ""}`, id: `c-${c.id}` });
  }
  for (const r of data.revisions || []) {
    if (r.due && !r.done) events.push({ date: r.due, kind: "revision", title: r.topic, id: `r-${r.id}` });
  }
  for (const g of goals || []) {
    if (g.endDate && !g.archived) events.push({ date: g.endDate, kind: "exam", title: g.title, id: `g-${g._id}` });
    for (const m of g.milestones || []) {
      if (m.date && !m.done) events.push({ date: m.date, kind: "milestone", title: `${g.title}: ${m.title}`, id: `m-${g._id}-${m.id || m.title}` });
    }
  }
  return events.sort((a, b) => a.date.localeCompare(b.date));
}

export function buildNotifications(data, goals, today) {
  const out = [];
  for (const a of data.assignments || []) {
    if (a.archived || a.status === "done" || !a.due) continue;
    const left = daysUntil(a.due, today);
    if (left !== null && left <= 2) out.push({ id: `assign-${a.id}-${a.due}`, kind: "assignment", title: a.title, date: a.due, left });
  }
  for (const c of data.career || []) {
    if (!c.deadline || ["offer", "rejected", "done"].includes(c.status)) continue;
    const left = daysUntil(c.deadline, today);
    if (left !== null && left <= 3) out.push({ id: `career-${c.id}-${c.deadline}`, kind: "career", title: c.title, date: c.deadline, left });
  }
  for (const r of data.revisions || []) {
    if (!r.done && r.due && r.due <= today) out.push({ id: `rev-${r.id}-${r.due}`, kind: "revision", title: r.topic, date: r.due, left: daysUntil(r.due, today) });
  }
  const target = data.academicProfile?.attendanceTarget || 75;
  for (const c of data.courses || []) {
    const info = attendanceInfo(c, target);
    if (info.warning) out.push({ id: `att-${c.id}-${info.pct}`, kind: "attendance", title: c.name, date: today, left: null, pct: info.pct });
  }
  for (const g of goals || []) {
    if (!g.endDate || g.archived) continue;
    const left = daysUntil(g.endDate, today);
    if (left !== null && left >= 0 && left <= 7) out.push({ id: `exam-${g._id}-${g.endDate}`, kind: "exam", title: g.title, date: g.endDate, left });
  }
  const read = new Set(data.notificationsRead || []);
  return out.map((n) => ({ ...n, read: read.has(n.id) }));
}

export function searchAll(data, goals, query) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return [];
  const hit = (...parts) => parts.join(" ").toLowerCase().includes(q);
  const out = [];
  for (const g of goals || []) if (hit(g.title, g.category)) out.push({ kind: "goal", title: g.title, href: "/dashboard" });
  for (const n of data.notes || []) if (hit(n.title, n.body, n.subject)) out.push({ kind: "note", title: n.title, href: "/student" });
  for (const a of data.assignments || []) if (hit(a.title, a.subject, a.course)) out.push({ kind: "assignment", title: a.title, href: "/student" });
  for (const c of data.courses || []) if (hit(c.name, c.code, c.teacher)) out.push({ kind: "course", title: `${c.name}${c.code ? ` (${c.code})` : ""}`, href: "/academic" });
  for (const c of data.career || []) if (hit(c.title, c.org, c.type)) out.push({ kind: "career", title: c.title, href: "/academic?tab=career" });
  for (const d of data.devItems || []) if (hit(d.title, d.type)) out.push({ kind: "developer", title: d.title, href: "/academic?tab=developer" });
  for (const f of data.finance || []) if (hit(f.title, f.category)) out.push({ kind: "finance", title: f.title, href: "/academic?tab=finance" });
  for (const f of data.flashcards || []) if (hit(f.question, f.subject)) out.push({ kind: "flashcard", title: f.question, href: "/student" });
  return out.slice(0, 50);
}

export const VERSITY_TOOLS = [
  ["Cover Page", "/cover"], ["CV Builder", "/cv"], ["CGPA Calculator", "/cgpa"],
  ["Application Letter", "/application-letter"], ["Reference Generator", "/reference-generator"],
  ["Lab Report", "/lab-report"], ["Group Cover", "/group-cover"],
  ["Attendance Calculator", "/attendance-calculator"], ["Grade Calculator", "/grade-calculator"],
  ["Class Routine", "/class-routine"],
].map(([name, path]) => ({ name, url: `https://all-in-one-eight-pied.vercel.app${path}` }));

export const REVISION_GAPS = [1, 3, 7];
export function addDaysStr(base, days) {
  const d = new Date(`${base}T12:00:00`);
  d.setDate(d.getDate() + days);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function nextRevision(rev, today) {
  const stage = (rev.stage || 0) + 1;
  if (stage > REVISION_GAPS.length) return { ...rev, stage, done: true, due: "" };
  return { ...rev, stage, done: false, due: addDaysStr(today, REVISION_GAPS[stage - 1]) };
}
export function firstRevision(topic, subject, today, newId) {
  return { id: newId, topic, subject, stage: 1, due: addDaysStr(today, REVISION_GAPS[0]), done: false };
}
export function daysUntil(due, today) {
  if (!due) return null;
  return Math.round((new Date(`${due}T12:00:00`) - new Date(`${today}T12:00:00`)) / 86400000);
}
