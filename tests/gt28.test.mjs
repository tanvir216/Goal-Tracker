import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("gt28 dashboard board matches the ORDI layout", () => {
  const d = read("app/dashboard/page.js");
  for (const marker of ["ordi-panel", "Own<br/>Your<br/>Time", "Time Analytics", "Today's Tasks",
    "Time Tracker", "Goal Overview", "Add New Task", "scheduleBlocks", "weekSegments", "ringPct"]) {
    assert.ok(d.includes(marker), marker);
  }
  assert.ok(d.includes("toggleBlock(active, b, !done)"));
  assert.ok(d.includes("toggleTimer"));
  assert.ok(d.includes("goal-tracker-search"));
});

test("gt28 top bar has search, bell and avatar", () => {
  const t = read("components/TopBar.js");
  for (const marker of ["ordi-panel", "goal-tracker-search", "🔔", "#F26B1D", "Avatar"]) {
    assert.ok(t.includes(marker), marker);
  }
  assert.ok(t.includes("goal-tracker-queue-")); // logout warning kept
  assert.ok(read("public/sw.js").includes("goal-tracker-v12"));
});
