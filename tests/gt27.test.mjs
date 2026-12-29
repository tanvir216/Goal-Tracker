import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p) => readFileSync(join(root, p), "utf8");
test("gt32 Orbit palette: no ORDI orange brand colours remain in UI", () => {
  const old = ["#F26B1D", "#E85D04", "#FF6B00", "#C44E02"];
  const walk = (dir) => readdirSync(dir).flatMap((n) => {
    const f = join(dir, n);
    return statSync(f).isDirectory() ? walk(f) : /\.(js|css|svg)$/.test(n) ? [f] : [];
  });
  for (const dir of ["components"]) for (const file of walk(join(root, dir))) {
    const src = readFileSync(file, "utf8").toUpperCase();
    for (const hex of old) assert.ok(!src.includes(hex), `${file} still has ${hex}`);
  }
  assert.ok(read("tailwind.config.js").includes("#0B362A"));
  assert.ok(read("app/globals.css").includes("#FCF6EF"));
  assert.ok(read("app/globals.css").includes("#DDF491"));
});
test("gt32 cache bump and manifest", () => {
  assert.ok(read("public/sw.js").includes("goal-tracker-v21"));
  assert.ok(read("app/manifest.js").includes('"#0B362A"'));
  assert.ok(read("app/manifest.js").includes('start_url: "/"'));
});
test("gt32 keeps earlier fixes", () => {
  assert.ok(read("app/page.js").includes("VersityReport") || read("components/Footer.js").includes("VersityReport"));
  assert.ok(read("components/CardStrip.js").includes("wheel"));
  assert.ok(!read("app/page.js").includes("TODAY'S EXPEDITION"));
});
