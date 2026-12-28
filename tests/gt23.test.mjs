import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import manifest from "../app/manifest.js";

test("installed app starts on the homepage, not the dashboard", () => {
  const m = manifest();
  assert.equal(m.start_url, "/");
  assert.equal(m.id, "/");
  assert.ok(m.shortcuts.some((s) => s.url === "/dashboard"));
});

test("homepage never redirects a logged-in user to the dashboard", () => {
  const page = readFileSync(new URL("../app/page.js", import.meta.url), "utf8");
  assert.ok(!page.includes("router.push"));
  assert.ok(!page.includes("redirect("));
  assert.ok(page.includes('href={user ? "/dashboard" : "/signup"}'));
});

test("logo goes home and login lands on the homepage", () => {
  const topbar = readFileSync(new URL("../components/TopBar.js", import.meta.url), "utf8");
  assert.ok(topbar.includes('<Link href="/" aria-label="Goal Tracker home"'));
  const auth = readFileSync(new URL("../components/AuthForm.js", import.meta.url), "utf8");
  assert.ok(auth.includes('router.push("/")'));
  assert.ok(!auth.includes('router.push("/dashboard")'));
});
