import test from "node:test";
import assert from "node:assert/strict";
import { MOUNTAIN_PATH, mountainPoint } from "../lib/mountain.js";

test("mountain dot starts at the foot and ends at the summit", () => {
  const start = mountainPoint(0);
  const end = mountainPoint(100);
  assert.equal(start.x, MOUNTAIN_PATH[0][0]);
  assert.equal(start.y, MOUNTAIN_PATH[0][1]);
  assert.equal(end.x, MOUNTAIN_PATH[MOUNTAIN_PATH.length - 1][0]);
  assert.equal(end.y, MOUNTAIN_PATH[MOUNTAIN_PATH.length - 1][1]);
});

test("mountain dot climbs as percentage grows and clamps outside 0-100", () => {
  assert.ok(mountainPoint(50).y < mountainPoint(10).y);
  assert.ok(mountainPoint(90).x > mountainPoint(50).x);
  assert.deepEqual(mountainPoint(-20), mountainPoint(0));
  assert.deepEqual(mountainPoint(140), mountainPoint(100));
});

import { daysLeft, dateStr } from "../lib/stats.js";

test("daysLeft works without an explicit today (gt21 crash regression)", () => {
  assert.equal(daysLeft({ endDate: dateStr() }), 0);
  assert.equal(daysLeft({}), null);
  assert.equal(daysLeft(null), null);
});
