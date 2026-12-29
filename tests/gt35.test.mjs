import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("dashboard never blank while goals load: skeleton in main", () => {
  const d = read("app/dashboard/page.js");
  assert.ok(d.includes("loading && !goals.length"));
  assert.ok(d.includes("animate-pulse"));
});

test("empty or all-archived goals show panel with Add button, not blank", () => {
  const d = read("app/dashboard/page.js");
  assert.ok(d.includes("!liveGoals.length"));
  assert.ok(d.includes('tab === "today" || tab === "more"'));
  assert.ok(d.includes("openCreate()"));
});

test("load failure shows error panel with retry", () => {
  const d = read("app/dashboard/page.js");
  assert.ok(d.includes("loadError && !goals.length"));
  assert.ok(d.includes("loadGoals(user)"));
});

test("hung goals request times out instead of blank forever", () => {
  const d = read("app/dashboard/page.js");
  assert.ok(d.includes("Promise.race"));
  assert.ok(d.includes("12000"));
});

test("sidebar Add New Goal opens create form", () => {
  const top = read("components/TopBar.js");
  const d = read("app/dashboard/page.js");
  assert.ok(top.includes("goal-tracker-create"));
  assert.ok(d.includes('addEventListener("goal-tracker-create"'));
});

test("creating a goal lands on today board", () => {
  assert.ok(read("app/dashboard/page.js").includes('setTab("today")'));
});

test("every main segment has friendly error screen with retry", () => {
  for (const seg of ["dashboard", "settings", "report", "admin"]) {
    const p = `app/${seg}/error.js`;
    assert.ok(existsSync(new URL("../" + p, import.meta.url)), p);
    const s = read(p);
    assert.ok(s.includes("reset()"), p);
    assert.ok(s.includes('href="/"'), p);
  }
});

test("service worker cache bumped to v19", () => {
  assert.ok(read("public/sw.js").includes("goal-tracker-v19"));
});
