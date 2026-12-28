import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
test("gt32 Orbit tokens and real-data stats, no fake growth", () => {
  const d = read("app/dashboard/page.js");
  for (const marker of ["#0B362A", "#DDF491", "#FCF6EF", "weeklyPct", "completedMilestones", "upcomingMilestones", "weekBars"]) assert.ok(d.includes(marker), marker);
  assert.ok(!d.includes("↑ +1"));
  assert.ok(read("components/TopBar.js").includes("bg-[#DDF491] text-[#0B362A]"));
  assert.ok(read("app/page.js").includes('data-hero="compact"'));
});
