import test from "node:test";
import assert from "node:assert/strict";
import { dateStr, addDays, streak, goalProgress, badges, bnDigits, fmtDate, srsNext, autoPlanMilestones, isRestDay } from "../lib/stats.js";
import { mergeDays, mergeMilestones, mergeIelts, mergeGoal } from "../lib/merge.js";

const today = dateStr();
const day = (offset, minutes, done = ["a"]) => ({
  date: addDays(today, offset), done, minutes: { a: minutes }, totalMinutes: minutes, note: "", mood: "", diary: "",
});
const goal = (days, extra = {}) => ({
  title: "G", blocks: [{ id: "a", title: "A", minutes: 30 }, { id: "b", title: "B", minutes: 30 }],
  days, milestones: [], topics: [], archived: false, ...extra,
});

test("bnDigits converts only in bn", () => {
  assert.equal(bnDigits(2027, "bn"), "২০২৭");
  assert.equal(bnDigits(2027, "en"), "2027");
});

test("fmtDate Bangla month and digits", () => {
  assert.equal(fmtDate("2027-06-10", "bn"), "১০ জুন ২০২৭");
  assert.equal(fmtDate("2027-06-10", "en"), "10 Jun 2027");
});

test("streak counts consecutive days, empty today does not break", () => {
  assert.equal(streak([goal([day(-1, 30), day(-2, 30)])]), 2);
  assert.equal(streak([goal([day(0, 30), day(-1, 30), day(-3, 30)])]), 2);
});

test("streak skips rest days without breaking or counting", () => {
  const restWeekday = new Date(addDays(today, -1) + "T12:00:00").getDay();
  assert.equal(isRestDay(addDays(today, -1), [restWeekday]), true);
  assert.equal(streak([goal([day(-2, 30), day(-3, 30)])], [restWeekday]), 2);
});

test("archived goals excluded from streak and badges", () => {
  const g = goal([day(0, 600)], { archived: true });
  assert.equal(streak([g]), 0);
  assert.equal(badges([g]).every((b) => !b.got), true);
});

test("progress ignores deleted task ticks", () => {
  const g = goal([day(0, 30, ["a", "deleted-task"])], { startDate: today, endDate: addDays(today, 10) });
  assert.equal(goalProgress(g), 50);
});

test("progress denominator excludes rest days", () => {
  const start = addDays(today, -6);
  const restDays = [0, 1, 2, 3, 4, 5, 6].filter((d) => d !== new Date(today + "T12:00:00").getDay());
  const g = goal([day(0, 60, ["a", "b"])], { startDate: start, endDate: addDays(today, 30) });
  assert.equal(goalProgress(g, restDays), 100);
});

test("srsNext advances and resets", () => {
  assert.deepEqual(srsNext(0, true), { level: 1, days: 3 });
  assert.deepEqual(srsNext(3, false), { level: 0, days: 1 });
  assert.deepEqual(srsNext(5, true), { level: 5, days: 60 });
});

test("auto plan IELTS phases end on exam date", () => {
  const plan = autoPlanMilestones("ielts", "2026-12-28", "2027-06-10", "bn");
  assert.equal(plan.length, 7);
  assert.equal(plan[plan.length - 1].date, "2027-06-10");
  assert.equal(autoPlanMilestones("custom", "2027-01-01", "2027-03-01", "en").length, 4);
});

test("mergeDays unions same-date ticks and keeps max minutes", () => {
  const merged = mergeDays(
    [{ date: "2027-01-01", done: ["a"], minutes: { a: 20 }, totalMinutes: 20, note: "local", mood: "🙂", diary: "" }],
    [{ date: "2027-01-01", done: ["b"], minutes: { a: 35, b: 10 }, totalMinutes: 45, note: "server", mood: "", diary: "dear" }],
    ["a", "b"]
  );
  assert.equal(merged.length, 1);
  assert.deepEqual([...merged[0].done].sort(), ["a", "b"]);
  assert.equal(merged[0].minutes.a, 35);
  assert.equal(merged[0].totalMinutes, 45);
  assert.match(merged[0].note, /local/);
  assert.match(merged[0].note, /server/);
  assert.equal(merged[0].diary, "dear");
});

test("mergeMilestones unions by id and ORs done", () => {
  const merged = mergeMilestones(
    [{ id: "1", title: "A", date: "", done: true }],
    [{ id: "1", title: "A", date: "2027-02-01", done: false }, { id: "2", title: "B", date: "", done: false }]
  );
  assert.equal(merged.length, 2);
  assert.equal(merged.find((m) => m.id === "1").done, true);
});

test("mergeIelts unions scores, vocab SRS winner, errors, grammar max", () => {
  const merged = mergeIelts(
    { target: { overall: 8 }, scores: [{ date: "2027-01-01", listening: 7, reading: 7, writing: 6, speaking: 7 }],
      vocab: [{ word: "Inevitably", meaning: "x", srsLevel: 3, nextReview: "2027-02-01" }],
      errors: [{ mistake: "I goes", correct: "I go" }], grammar: { Article: 80 } },
    { scores: [{ date: "2027-01-08", listening: 7.5, reading: 7, writing: 6.5, speaking: 7 }],
      vocab: [{ word: "inevitably", meaning: "y", srsLevel: 1, nextReview: "2027-01-10" }, { word: "crucial", meaning: "z" }],
      errors: [{ mistake: "I goes", correction: "I go" }, { mistake: "more better", correction: "better" }],
      grammar: { Article: 60, "Verb Tense": 50 } }
  );
  assert.equal(merged.scores.length, 2);
  assert.equal(merged.vocab.length, 2);
  assert.equal(merged.vocab.find((v) => v.word.toLowerCase() === "inevitably").srsLevel, 3);
  assert.equal(merged.errors.length, 2);
  assert.equal(merged.grammar.Article, 80);
  assert.equal(merged.grammar["Verb Tense"], 50);
});

test("mergeGoal keeps server identity and merges collections", () => {
  const local = goal([day(0, 30)], { _id: "x", title: "Local title", milestones: [{ id: "m1", title: "M", done: true }] });
  const server = goal([day(-1, 30)], { _id: "x", title: "Server title", updatedAt: "2027-01-01T00:00:00.000Z" });
  const merged = mergeGoal(local, server);
  assert.equal(merged.title, "Local title");
  assert.equal(merged.updatedAt, "2027-01-01T00:00:00.000Z");
  assert.equal(merged.days.length, 2);
  assert.equal(merged.milestones.length, 1);
});
