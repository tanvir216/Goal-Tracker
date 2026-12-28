import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p) => readFileSync(join(root, p), "utf8");

test("gt27 ORDI palette: no old green brand colours remain", () => {
  const old = ["#1F6F4A", "#6FCF97", "#A8E61E", "#C8FF3D", "#0F1712", "#17573A"];
  const walk = (dir) => readdirSync(dir).flatMap((n) => {
    const f = join(dir, n);
    return statSync(f).isDirectory() ? walk(f) : /\.(js|css|svg)$/.test(n) ? [f] : [];
  });
  for (const dir of ["app", "components", "lib"]) {
    for (const file of walk(join(root, dir))) {
      const src = readFileSync(file, "utf8").toUpperCase();
      for (const hex of old) assert.ok(!src.includes(hex), `${file} still has ${hex}`);
    }
  }
  assert.ok(read("tailwind.config.js").includes("#E85D04"));
  assert.ok(read("app/globals.css").includes("#F6E8D2"));
});

test("gt27 dashboard headline and cache bump", () => {
  assert.ok(read("app/dashboard/page.js").includes("Own your"));
  assert.ok(read("public/sw.js").includes("goal-tracker-v9"));
  assert.ok(read("app/manifest.js").includes('"#E85D04"'));
  assert.ok(read("app/manifest.js").includes('start_url: "/"'));
});

test("gt27 keeps earlier fixes", () => {
  assert.ok(read("app/page.js").includes("VersityReport") || read("components/Footer.js").includes("VersityReport"));
  assert.ok(read("components/CardStrip.js").includes("wheel"));
  assert.ok(!read("app/page.js").includes("TODAY'S EXPEDITION"));
});
