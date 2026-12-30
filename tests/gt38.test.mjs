import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sanitizeStudent, firstRevision, nextRevision, daysUntil, STUDENT_LIMITS } from "../lib/student.js";
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("student sanitize: limits, validation, junk dropped", () => {
  const out = sanitizeStudent({
    notes: Array.from({ length: 400 }, (_, i) => ({ id: `n${i}`, title: "x".repeat(300), body: "b", pinned: true })),
    classes: [{ subject: "Math", day: 9, start: "25:99", end: "10:00" }, null, "junk"],
    assignments: [{ title: "HW", due: "not-a-date", done: true }],
    revisions: [{ topic: "Tense", stage: 99, due: "2026-12-30" }],
    flashcards: [{ question: "Q", answer: "" }, { question: "Q2", answer: "A2", known: true }],
  });
  assert.equal(out.notes.length, STUDENT_LIMITS.notes);
  assert.equal(out.notes[0].title.length, 160);
  assert.equal(out.classes.length, 1);
  assert.equal(out.classes[0].day, 0);
  assert.equal(out.classes[0].start, "");
  assert.equal(out.assignments[0].due, "");
  assert.equal(out.revisions[0].stage, 0);
  assert.equal(out.flashcards.length, 1);
  const empty = sanitizeStudent(null); assert.deepEqual(empty.notes, []); assert.deepEqual(empty.courses, []); assert.equal(empty.academicProfile.attendanceTarget, 75);
});

test("revision gaps 1, 3, 7 days then finished", () => {
  let r = firstRevision("Tense", "English", "2026-12-29", "r1");
  assert.equal(r.due, "2026-12-30");
  r = nextRevision(r, "2026-12-30");
  assert.equal(r.due, "2027-01-02");
  r = nextRevision(r, "2027-01-02");
  assert.equal(r.due, "2027-01-09");
  r = nextRevision(r, "2027-01-09");
  assert.equal(r.done, true);
  assert.equal(daysUntil("2026-12-31", "2026-12-29"), 2);
  assert.equal(daysUntil("2026-12-28", "2026-12-29"), -1);
});

test("student API is auth-only, rate limited, own data only", () => {
  const api = read("app/api/student/route.js");
  assert.match(api, /getCurrentUser/);
  assert.match(api, /401/);
  assert.match(api, /checkRateLimit\(req, "student-save"/);
  assert.match(api, /findOne\(\{ user: user\._id \}\)/);
  assert.match(api, /sanitizeStudent/);
  const model = read("models/Student.js");
  assert.match(model, /unique: true/);
});

test("AI chat: server key only, login, rate limit, graceful off state", () => {
  const api = read("app/api/ai/route.js");
  assert.match(api, /GROQ_API_KEY/);
  assert.match(api, /AI_API_KEY/);
  assert.match(api, /api\.groq\.com\/openai\/v1/);
  assert.match(api, /openai\/gpt-oss-20b/);
  assert.match(api, /getCurrentUser/);
  assert.match(api, /checkRateLimit\(req, "ai-chat"/);
  assert.match(api, /ai_not_configured/);
  assert.match(api, /AbortController/);
  const page = read("app/student/page.js");
  assert.ok(!page.includes("GROQ_API_KEY"));
  assert.ok(!page.includes("api.groq.com"));
  assert.match(page, /AI Study Chat/);
});

test("student page has all sections and nav reaches it", () => {
  const page = read("app/student/page.js");
  for (const label of ["Notes", "Class Routine", "Assignment", "Revision", "Flashcard", "Exam", "Syllabus"]) {
    assert.ok(page.includes(label), label);
  }
  const top = read("components/TopBar.js");
  assert.ok((top.match(/href: "\/student"/g) || []).length >= 2);
  assert.match(top, /gt-bottombar/);
  assert.ok(read("app/dashboard/page.js").includes("<StudentSummary />"));
  assert.ok(read("public/sw.js").includes("goal-tracker-v23"));
});
