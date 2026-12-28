import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), "utf8");
const topbar = read("../components/TopBar.js");
const auth = read("../components/AuthForm.js");
const footer = read("../components/Footer.js");

test("sidebar logo links home and sits above the sticky header", () => {
  assert.match(topbar, /gt-sidebar[^"]*z-50/);
  assert.match(topbar, /<Link href="\/" aria-label="Goal Tracker home" className="flex cursor-pointer/);
});
test("sticky header does not block clicks outside its panel", () => {
  assert.match(topbar, /<header className="pointer-events-none sticky/);
  assert.match(topbar, /ordi-panel pointer-events-auto/);
});
test("phone top bar, footer and login logo all link home with pointer cursor", () => {
  assert.equal((topbar.match(/aria-label="Goal Tracker home" className="[^"]*cursor-pointer/g) || []).length, 3);
  assert.match(footer, /<Link href="\/" aria-label="Goal Tracker home" className="[^"]*cursor-pointer/);
  assert.match(auth, /<Link href="\/" aria-label="Goal Tracker home" className="[^"]*cursor-pointer/);
});
