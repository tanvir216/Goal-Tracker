import test from "node:test";
import assert from "node:assert/strict";
import { fmtHours, weekRange, weekStartOf, goalProgress, streak, dateStr, addDays } from "../lib/stats.js";

test("week starts Sunday everywhere", () => {
  // 2026-12-27 is a Sunday, 2026-12-28 Monday
  assert.equal(weekStartOf("2026-12-27"), "2026-12-27");
  assert.equal(weekStartOf("2026-12-28"), "2026-12-27");
  assert.equal(weekStartOf("2027-01-02"), "2026-12-27"); // Saturday
  const r = weekRange(0, "2026-12-30");
  assert.equal(r.from, "2026-12-27"); assert.equal(r.to, "2027-01-02");
});
test("Bangla hours wording", () => {
  assert.equal(fmtHours(60, "bn"), "১ ঘণ্টা");
  assert.equal(fmtHours(1440, "bn"), "২৪ ঘণ্টা");
  assert.equal(fmtHours(60, "en"), "1 hour");
  assert.equal(fmtHours(120, "en"), "2 hours");
});
test("share/dashboard same stats with rest days", () => {
  const today = dateStr();
  const goal = { blocks: [{ id: "a" }], startDate: addDays(today, -13), endDate: addDays(today, 30),
    days: [0,1,2,3,4,5,6,7,8,9].map((n) => ({ date: addDays(today, -n), done: ["a"], totalMinutes: 60 })) };
  const rest = [new Date(addDays(today,-2)+"T12:00:00").getDay()];
  // share route now calls exactly these functions with restDays
  assert.ok(streak([goal], rest) >= 4);
  assert.ok(goalProgress(goal, rest) > goalProgress(goal, []));
});
