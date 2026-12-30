import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(root, p), "utf8");
function walk(dir) {
  return readdirSync(path.join(root, dir)).flatMap((n) => {
    const p = path.join(dir, n);
    return statSync(path.join(root, p)).isDirectory() ? walk(p) : [p];
  });
}
test("gt43 softer green everywhere, no old dark forest", () => {
  const files = [...walk("app"), ...walk("components"), ...walk("lib"), "tailwind.config.js"]
    .filter((p) => /\.(js|css|svg)$/.test(p));
  for (const p of files) {
    const s = read(p);
    assert.ok(!s.includes("#0B362A") && !s.includes("#174B3B"), p);
  }
  assert.ok(read("tailwind.config.js").includes('"#256B52"'));
  assert.ok(read("app/globals.css").includes("linear-gradient(150deg, #2E7D5F 0%, #256B52 55%, #2E7D5F 100%)"));
  assert.ok(read("app/globals.css").includes(".btn-dark:hover { background-color: #2E7D5F; }"));
  assert.ok(read("components/FocusTimer.js").includes("#1E5B47 70%"));
  assert.ok(read("public/sw.js").includes("goal-tracker-v23"));
});
