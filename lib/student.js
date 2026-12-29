// Student data: notes, class routine, assignments, revisions, flashcards.
// Pure helpers — sanitize everything before it reaches the database.
export const STUDENT_LIMITS = { notes: 300, classes: 100, assignments: 200, revisions: 200, flashcards: 500 };
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const id = (v) => str(v, 64) || Math.random().toString(36).slice(2, 10);
const date = (v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
const time = (v) => (typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : "");
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);

export function sanitizeStudent(input) {
  if (!input || typeof input !== "object") input = {};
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
      .map((a) => ({
        id: id(a.id), title: str(a.title, 200) || "Assignment", subject: str(a.subject, 80),
        due: date(a.due), done: !!a.done,
      })),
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
  };
}

export const REVISION_GAPS = [1, 3, 7];
export function addDaysStr(base, days) {
  const d = new Date(`${base}T12:00:00`);
  d.setDate(d.getDate() + days);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
// Revision done -> next gap (1 -> 3 -> 7 days); after the last one it is finished.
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
