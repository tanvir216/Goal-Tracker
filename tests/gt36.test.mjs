import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
test("overview has no duplicate goal-details section below", () => {
  const d = read("app/dashboard/page.js");
  assert.ok(d.includes('tab === "goals" || tab === "more"'));
  assert.ok(!d.includes('tab === "today" || tab === "more" ? "" : "hidden"} ${tab === "today"'));
});
test("mountain, note, mood, milestones, syllabus reachable from My Goals", () => {
  const d = read("app/dashboard/page.js");
  assert.ok(d.includes("<MountainCard"));
  for (const id of ["day-note", "day-diary"]) assert.ok(d.includes(id), id);
  assert.ok(d.includes("editingMilestoneId"));
  assert.ok(d.includes("seedTopics"));
});
test("overview add-task goes to My Goals editor, not a hidden section", () => {
  const d = read("app/dashboard/page.js");
  assert.ok(!d.includes('getElementById("goal-details")'));
  assert.ok(d.includes('startEditTasks(active); setTab("goals")'));
});
test("no big footer inside dashboard", () => {
  assert.ok(read("components/Footer.js").includes('pathname === "/dashboard"'));
});

test("my goals card click opens that goal on overview", () => {
  const d = read("app/dashboard/page.js");
  assert.ok(d.includes('setActiveId(g._id); setEditingTasks(false); setTaskError(""); setTab("today")'));
});
