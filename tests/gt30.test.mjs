import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../app/page.js", import.meta.url), "utf8");
const sw = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");

test("homepage hero is compact, not full screen", () => {
  assert.ok(page.includes('data-hero="compact"'));
  assert.ok(!page.includes("lg:text-[3.7rem]"));
  assert.ok(!page.includes("xl:text-[4rem]"));
  assert.ok(page.includes("lg:text-[2.6rem]"));
  assert.ok(page.includes("md:py-7"));
  assert.ok(!page.includes("md:pb-12"));
});

test("compact hero keeps finder, stats, dashboard and goal cards", () => {
  assert.ok(page.includes("Quick Goal Finder"));
  assert.ok(page.includes('t(lang, "dashboard")'));
  assert.ok(page.includes("GoalStrip"));
  assert.ok(page.includes("VersityReport"));
  assert.ok(sw.includes("goal-tracker-v17"));
});

test("bottom bar and sidebar have Account, no direct logout", () => {
  const top = readFileSync(new URL("../components/TopBar.js", import.meta.url), "utf8");
  assert.ok(top.includes('href="/settings?section=profile"'));
  assert.ok(top.includes("Account"));
  assert.ok(!top.includes("onClick={logout}"));
  assert.ok(!top.includes("বের হন"));
  const settings = readFileSync(new URL("../app/settings/page.js", import.meta.url), "utf8");
  assert.ok(settings.includes("onClick={logout}"));
  assert.ok(settings.includes("goal-tracker-queue-"));
  assert.ok(settings.includes("window.confirm"));
});

test("timer has minus, plus and a working stop/reset", () => {
  const d = readFileSync(new URL("../app/dashboard/page.js", import.meta.url), "utf8");
  assert.ok(d.includes("adjustTimer(-5)"));
  assert.ok(d.includes("adjustTimer(5)"));
  assert.ok(d.includes("function stopTimer()"));
  assert.ok(d.includes("timerBaseRef"));
  assert.ok(d.includes("onClick={stopTimer}"));
  assert.ok(d.includes("timerTargetRef.current = {")); // gt25 target capture kept
});
