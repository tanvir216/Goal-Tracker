import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../app/page.js", import.meta.url), "utf8");

test("hero demo card is removed from the homepage", () => {
  assert.ok(!page.includes("PreviewCard"));
  assert.ok(!page.includes("72%"));
  assert.ok(!page.includes("18.5"));
  assert.ok(!page.includes("Grammar"));
  assert.ok(!page.includes("expedition"));
});

test("hero keeps headline, quick finder, stats and dashboard button", () => {
  assert.ok(page.includes("Quick Goal Finder") || page.includes("Quick goal finder"));
  assert.ok(page.includes('t(lang, "dashboard")'));
  assert.ok(page.includes("templates") || page.includes("Template"));
  assert.ok(page.includes("VersityReport"));
});
