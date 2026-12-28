import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { mergeGoal, sanitizeMilestones, sanitizeDays } from "../lib/merge.js";
import { streak, goalProgress, dateStrInTimezone } from "../lib/stats.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("account GET does not use an undefined req; delete is rate limited", () => {
  const src = read("app/api/account/route.js");
  const getBody = src.slice(src.indexOf("export async function GET"), src.indexOf("export async function PATCH"));
  assert.ok(!/\breq\b/.test(getBody), "GET must not reference req");
  const deleteBody = src.slice(src.indexOf("export async function DELETE"));
  assert.ok(deleteBody.includes('"account-delete"'), "DELETE keeps the rate limit");
});

test("password change is rate limited", () => {
  assert.ok(read("app/api/account/password/route.js").includes('"password-change"'));
});

test("offline queue merge keeps newer server work and offline ticks", () => {
  const server = {
    _id: "g1", title: "IELTS", blocks: [{ id: "a", title: "A", minutes: 30 }, { id: "b", title: "B", minutes: 30 }],
    days: [{ date: "2026-12-28", done: ["b"], minutes: { b: 30 }, totalMinutes: 30 }],
    milestones: [], topics: [], updatedAt: "2026-12-28T10:00:00Z",
  };
  const queuedOld = {
    ...server,
    days: [{ date: "2026-12-28", done: ["a"], minutes: { a: 30 }, totalMinutes: 30 }],
    updatedAt: "2026-12-27T10:00:00Z",
  };
  const merged = mergeGoal(queuedOld, server);
  assert.deepEqual([...merged.days[0].done].sort(), ["a", "b"]);
  assert.equal(merged.days[0].totalMinutes, 60);
});

test("untick tombstone beats the other device tick; re-tick wins again", () => {
  const base = {
    _id: "g1", title: "X", blocks: [{ id: "a", title: "A", minutes: 30 }],
    milestones: [], topics: [],
  };
  const ticked = { ...base, days: [{ date: "2026-12-28", done: ["a"], minutes: { a: 30 }, doneAt: { a: 1000 } }] };
  const unticked = { ...base, days: [{ date: "2026-12-28", done: [], minutes: { a: 30 } }],
    unticked: [{ date: "2026-12-28", id: "a", at: 2000 }] };
  assert.deepEqual(mergeGoal(unticked, ticked).days[0].done, []);
  const reticked = { ...unticked, days: [{ date: "2026-12-28", done: ["a"], minutes: { a: 30 }, doneAt: { a: 3000 } }] };
  assert.deepEqual(mergeGoal(reticked, ticked).days[0].done, ["a"]);
});

test("deleted task does not come back in merge", () => {
  const base = { _id: "g1", title: "X", milestones: [], topics: [], days: [] };
  const withBlock = { ...base, blocks: [{ id: "a", title: "A", minutes: 30 }, { id: "b", title: "B", minutes: 30 }] };
  const deleted = { ...base, blocks: [{ id: "a", title: "A", minutes: 30 }],
    removedBlocks: [{ id: "b", at: 2000 }] };
  assert.deepEqual(mergeGoal(deleted, withBlock).blocks.map((b) => b.id), ["a"]);
});

test("milestone completedAt survives sanitize and merge", () => {
  const clean = sanitizeMilestones([{ id: "m1", title: "M", date: "2026-12-01", done: true, completedAt: "2026-12-20" }]);
  assert.equal(clean.milestones[0].completedAt, "2026-12-20");
  const merged = mergeGoal(
    { milestones: clean.milestones, blocks: [], days: [], topics: [] },
    { milestones: [{ id: "m1", title: "M", date: "2026-12-01", done: false }], blocks: [], days: [], topics: [] },
  );
  assert.equal(merged.milestones[0].done, true);
  assert.equal(merged.milestones[0].completedAt, "2026-12-20");
});

test("sanitizeDays keeps doneAt and counts only done minutes", () => {
  const r = sanitizeDays([{ date: "2026-12-28", done: ["a"], minutes: { a: 30, b: 45 }, doneAt: { a: 123 } }]);
  assert.equal(r.days[0].doneAt.a, 123);
  assert.equal(r.days[0].totalMinutes, 30);
});

test("share streak/progress use Dhaka today, not UTC yesterday", () => {
  // 2026-12-28 20:00 UTC = 2026-12-29 02:00 in Dhaka.
  const instant = new Date("2026-12-28T20:00:00Z");
  assert.equal(dateStrInTimezone("Asia/Dhaka", instant), "2026-12-29");
  const goal = {
    startDate: "2026-12-28", endDate: "2026-12-31", archived: false,
    blocks: [{ id: "a", title: "A", minutes: 30 }],
    days: [
      { date: "2026-12-28", done: ["a"], minutes: { a: 30 }, totalMinutes: 30 },
      { date: "2026-12-29", done: ["a"], minutes: { a: 30 }, totalMinutes: 30 },
    ],
  };
  assert.equal(streak([goal], [], "2026-12-29"), 2);
  assert.equal(goalProgress(goal, [], "2026-12-29"), 100);
});

test("timer captures goal/task/date at start", () => {
  const src = read("app/dashboard/page.js");
  assert.ok(src.includes("timerTargetRef.current = {"));
  assert.ok(src.includes("target?.goalId"));
  assert.ok(src.includes("target?.date"));
});

test("logout warns when offline work is still queued", () => {
  const src = read("app/settings/page.js");
  assert.ok(src.includes("goal-tracker-queue-"));
  assert.ok(src.includes("window.confirm"));
});

test("every API route file exports at least one handler", () => {
  const root = fileURLToPath(new URL("../app/api", import.meta.url));
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (name === "route.js") files.push(full);
    }
  };
  walk(root);
  assert.ok(files.length >= 18, `expected many routes, got ${files.length}`);
  for (const file of files) {
    const src = readFileSync(file, "utf8");
    assert.ok(/export async function (GET|POST|PUT|PATCH|DELETE)\b/.test(src), file);
    assert.ok(!/String\(user\?\._id \|\| me\?\._id/.test(src), file);
  }
});
