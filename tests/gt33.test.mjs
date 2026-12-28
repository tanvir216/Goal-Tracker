import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(fileURLToPath(new URL("../package.json", import.meta.url)));
const read = (p) => readFileSync(path.join(root, p), "utf8");

test("gt33 session cache: second fetchMe does not hit network", async () => {
  const store = new Map();
  globalThis.sessionStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
  };
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    return { ok: true, status: 200, json: async () => ({ user: { id: "1", name: "Tanvir", email: "t@example.com" } }) };
  };
  const session = await import("../lib/session.js");
  const first = await session.fetchMe();
  const second = await session.fetchMe();
  assert.equal(first.name, "Tanvir");
  assert.equal(second.name, "Tanvir");
  assert.equal(calls, 1);
  assert.equal(session.peekMe().email, "t@example.com");
  session.clearSessionCache();
  assert.equal(session.peekMe(), null);
});

test("gt33 pages fetch in parallel, not serial", () => {
  const dash = read("app/dashboard/page.js");
  assert.match(dash, /goalsPromise = fetch\("\/api\/goals"/);
  assert.match(dash, /loadGoals\(meUser, goalsPromise\)/);
  assert.match(dash, /loading && !goals\.length && !user/);
  assert.match(read("app/report/page.js"), /goalsPromise/);
  assert.match(read("app/admin/page.js"), /usersPromise/);
  assert.match(read("components/TopBar.js"), /router\.prefetch/);
});

test("gt33 mongo connect cannot hang 30s", () => {
  assert.match(read("lib/db.js"), /serverSelectionTimeoutMS: 5000/);
});

test("gt33 every goal card and overview row has edit/archive/delete menu", () => {
  const dash = read("app/dashboard/page.js");
  assert.match(dash, /function GoalMenu/);
  assert.equal((dash.match(/<GoalMenu /g) || []).length, 2);
  assert.match(dash, /onEdit=\{openEditGoal\} onArchive=\{archiveGoal\} onDelete=\{deleteGoal\}/);
  assert.match(dash, /text-red-700[^>]*>🗑️/);
  assert.match(dash, /confirm\(lang === "bn" \? "এই Goal মুছে ফেলবেন\?"/);
});
