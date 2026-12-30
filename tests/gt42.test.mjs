import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
test("gt42 no heroui/framer in bundle path", () => {
  assert.ok(!read("components/Providers.js").includes("@heroui"));
  assert.ok(!read("tailwind.config.js").includes("@heroui"));
  const pkg = JSON.parse(read("package.json"));
  assert.ok(!pkg.dependencies["@heroui/react"]);
  assert.ok(!pkg.dependencies["framer-motion"]);
});
test("gt42 singapore region and sw v22 cache-first shell", () => {
  assert.deepEqual(JSON.parse(read("vercel.json")).regions, ["sin1"]);
  const sw = read("public/sw.js");
  assert.ok(sw.includes("goal-tracker-v23"));
  assert.ok(sw.includes('"/dashboard"'));
  assert.ok(sw.includes("return cached || network"));
});
test("gt42 homepage versityreport text, no PDF Tools", () => {
  const home = read("app/page.js");
  assert.ok(!home.includes("PDF Tools"));
  assert.ok(home.includes("Application"));
});
test("gt42 ielts panel lazy", () => {
  assert.ok(read("app/dashboard/page.js").includes('dynamic(() => import("@/components/IeltsPanel")'));
});
