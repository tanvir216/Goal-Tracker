import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
test("top navbar is a solid sticky bar, content scrolls under it", () => {
  const top = read("components/TopBar.js");
  const css = read("app/globals.css");
  assert.match(top, /<header className="gt-topbar sticky top-0 z-40/);
  assert.ok(!top.includes("pointer-events-none sticky"));
  assert.match(css, /\.gt-topbar \{[^}]*background-color: #FCF6EF;[^}]*border-bottom:/);
  assert.match(css, /html\[data-theme="dark"\] \.gt-topbar \{[^}]*background-color: #101A17;/);
  assert.match(top, /gt-sidebar[^\"]*z-50/);
  assert.match(top, /aria-label="Goal Tracker home"/);
});
test("dark mode: lime surfaces carry dark green text", () => {
  const css = read("app/globals.css");
  assert.ok(css.includes('.bg-volt-400 .text-ink-900'));
  assert.ok(css.includes('.bg-\\[\\#DDF491\\] .text-white'));
  assert.match(css, /html\[data-theme="dark"\] \.bg-volt-400, html\[data-theme="dark"\] \.bg-volt-500,[^}]*color: #0B362A !important;/);
});
test("dark mode: search, muted text and calendar are readable", () => {
  const css = read("app/globals.css");
  assert.ok(css.includes(".gt-search"));
  assert.ok(css.includes('html[data-theme="dark"] .text-\\[\\#686D68\\] { color: rgba(241, 245, 239, 0.78)'));
  assert.ok(css.includes('html[data-theme="dark"] .bg-\\[\\#E5E7EB\\]'));
  assert.ok(css.includes('html[data-theme="dark"] .ring-ink-900'));
  assert.ok(read("public/sw.js").includes("goal-tracker-v19"));
});
