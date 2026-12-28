import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
test("gt32 left sidebar holds all nav items, Orbit green", () => {
  const t = read("components/TopBar.js");
  for (const marker of ["gt-sidebar", "gt-bottombar", "Add New Goal", "Dream bigger",
    "goal-tracker-tab", "#DDF491", "Avatar", "InstallButton", "w-60"]) assert.ok(t.includes(marker), marker);
  assert.ok(!t.includes(">Menu <"));
  assert.ok(t.includes("goal-tracker-queue-"));
  const d = read("app/dashboard/page.js");
  assert.ok(d.includes("goal-tracker-tab"));
  assert.ok(d.includes("Make today"));
  assert.ok(read("app/globals.css").includes("body:has(.gt-sidebar)"));
  assert.ok(read("public/sw.js").includes("goal-tracker-v14"));
});
