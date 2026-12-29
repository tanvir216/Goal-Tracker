import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  sanitizeStudent, attendanceInfo, cgpaInfo, financeInfo, studyInfo,
  calendarEvents, buildNotifications, searchAll, VERSITY_TOOLS, EMPTY_STUDENT,
} from "../lib/student.js";
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("gt39 sanitize new collections and junk urls", () => {
  const out = sanitizeStudent({
    courses: [{ name: "CSE", code: "CSE2101", credit: 99, totalClasses: 20, present: 10 }],
    career: [{ type: "bogus", title: "Job", link: "javascript:alert(1)", status: "bogus" }],
    finance: [{ type: "expense", title: "Food", amount: 100, date: "2026-12-30" }, { title: "Bad", amount: 5, date: "no" }],
    academicProfile: { university: "PU", attendanceTarget: 500, github: "https://github.com/x" },
    assignments: [{ title: "HW", status: "in-progress", priority: "high", course: "CSE", link: "https://x.test" }],
  });
  assert.equal(out.courses[0].credit, 30);
  assert.equal(out.career[0].type, "job");
  assert.equal(out.career[0].link, "");
  assert.equal(out.finance.length, 1);
  assert.equal(out.academicProfile.attendanceTarget, 100);
  assert.equal(out.assignments[0].status, "in-progress");
  assert.equal(EMPTY_STUDENT.academicProfile.dailyStudyTarget, 120);
});

test("attendance, cgpa, finance, study maths", () => {
  const low = attendanceInfo({ totalClasses: 20, present: 10 }, 75);
  assert.equal(low.pct, 50); assert.equal(low.warning, true); assert.equal(low.mustAttend, 20);
  const ok = attendanceInfo({ totalClasses: 20, present: 18 }, 75);
  assert.equal(ok.pct, 90); assert.equal(ok.canMiss, 4);
  assert.deepEqual(cgpaInfo([{ gpa: 3.5, credits: 10 }, { gpa: 3.0, credits: 10 }]), { cgpa: 3.25, credits: 20 });
  assert.deepEqual(financeInfo([
    { type: "income", amount: 1000, date: "2026-12-01" },
    { type: "expense", amount: 300, date: "2026-12-02" },
    { type: "savings", amount: 200, date: "2026-12-03" },
    { type: "expense", amount: 999, date: "2026-11-03" },
  ], "2026-12"), { income: 1000, expense: 300, savings: 200, balance: 500 });
  assert.deepEqual(studyInfo([{ date: "2026-12-30", planned: 60, actual: 45 }], "2026-12-30"),
    { planned: 60, actual: 45, todayActual: 45 });
});

test("calendar, notifications, search, tools", () => {
  const data = sanitizeStudent({
    assignments: [{ id: "a1", title: "Lab report", due: "2026-12-31", status: "pending" }],
    courses: [{ id: "c1", name: "Math", totalClasses: 20, present: 10 }],
    notes: [{ id: "n1", title: "Grammar note", body: "tense" }],
  });
  const goals = [{ _id: "g1", title: "IELTS", endDate: "2027-01-03", milestones: [{ id: "m1", title: "Mock", date: "2027-01-01" }] }];
  const events = calendarEvents(data, goals);
  assert.equal(events[0].date, "2026-12-31");
  assert.ok(events.some((e) => e.kind === "exam"));
  const notes = buildNotifications(data, goals, "2026-12-30");
  assert.ok(notes.some((n) => n.kind === "assignment"));
  assert.ok(notes.some((n) => n.kind === "attendance"));
  assert.ok(searchAll(data, goals, "grammar").some((r) => r.kind === "note"));
  assert.ok(searchAll(data, goals, "ielts").some((r) => r.kind === "goal"));
  assert.equal(VERSITY_TOOLS.length, 10);
  assert.ok(VERSITY_TOOLS.every((t) => t.url.startsWith("https://all-in-one-eight-pied.vercel.app/")));
});

test("academic page, nav, backup and sw wired", () => {
  const page = read("app/academic/page.js");
  for (const label of ["Academic", "Study Planner", "Career", "Developer", "Finance", "Calendar", "VersityReport Tools", "Notification"]) {
    assert.ok(page.includes(label), label);
  }
  const top = read("components/TopBar.js");
  assert.ok((top.match(/\/academic/g) || []).length >= 3);
  assert.match(top, /tab=notifications/);
  const backup = read("app/api/backup/route.js");
  assert.match(backup, /version: 3/);
  assert.match(backup, /sanitizeStudent/);
  assert.ok(read("public/sw.js").includes("goal-tracker-v21"));
  const student = read("app/student/page.js");
  assert.match(student, /in-progress/);
  assert.match(student, /archived/);
});
