import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
test("gt32 dashboard board matches the Orbit layout", () => {
  const d = read("app/dashboard/page.js");
  for (const marker of ["Make today", "Small steps.", "Big changes.", "Weekly Activity",
    "Upcoming Milestones", "Your Goals", "Today's Tasks", "Time Tracker", "Add New Task", "ringPct"]) {
    assert.ok(d.includes(marker), marker);
  }
  assert.ok(!d.includes("ordi-panel"));
  assert.ok(d.includes("toggleBlock(active, b, !done)"));
  assert.ok(d.includes("toggleTimer"));
  assert.ok(d.includes("goal-tracker-search"));
});
test("gt32 top bar has search, bell and avatar", () => {
  const t = read("components/TopBar.js");
  for (const marker of ["goal-tracker-search", "🔔", "#DDF491", "Avatar"]) assert.ok(t.includes(marker), marker);
  assert.ok(t.includes("goal-tracker-queue-"));
  assert.ok(read("public/sw.js").includes("goal-tracker-v20"));
});
