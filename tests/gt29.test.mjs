import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("gt29 left sidebar holds all nav items, ORDI orange kept", () => {
  const t = read("components/TopBar.js");
  for (const marker of ["gt-sidebar", "gt-bottombar", "Add New Goal", "Dream bigger",
    "goal-tracker-tab", "#F26B1D", "Avatar", "InstallButton"]) {
    assert.ok(t.includes(marker), marker);
  }
  assert.ok(!t.includes(">Menu <"), "top Menu button removed");
  assert.ok(t.includes("goal-tracker-queue-")); // logout warning kept
  const d = read("app/dashboard/page.js");
  assert.ok(d.includes("goal-tracker-tab"));
  assert.ok(!d.includes("pt-44"), "narrow icon rail removed");
  assert.ok(d.includes("Own<br/>Your<br/>Time")); // gt28 board kept
  assert.ok(read("app/globals.css").includes("body:has(.gt-sidebar)"));
  assert.ok(read("public/sw.js").includes("goal-tracker-v13"));
});
