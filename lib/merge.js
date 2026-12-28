const arr = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (typeof v === "string" ? v : "");
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));

function mergeText(local, server) {
  const a = str(local);
  const b = str(server);
  if (!a) return b;
  if (!b || a === b) return a;
  if (a.includes(b)) return a;
  if (b.includes(a)) return b;
  return `${a} | ${b}`;
}

export function mergeDays(localDays, serverDays, blockIds, unticked = []) {
  const allowed = Array.isArray(blockIds) && blockIds.length ? new Set(blockIds.map(String)) : null;
  const byDate = new Map();
  const add = (day, isLocal) => {
    if (!day || typeof day !== "object" || !str(day.date)) return;
    const date = str(day.date);
    let entry = byDate.get(date);
    if (!entry) {
      entry = { date, done: [], minutes: {}, doneAt: {}, totalMinutes: 0, note: "", mood: "", diary: "" };
      byDate.set(date, entry);
    }
    for (const id of arr(day.done).map(String)) {
      if (allowed && !allowed.has(id)) continue;
      if (!entry.done.includes(id)) entry.done.push(id);
    }
    const minutes = day.minutes && typeof day.minutes === "object" && !Array.isArray(day.minutes) ? day.minutes : {};
    for (const [id, value] of Object.entries(minutes)) {
      if (allowed && !allowed.has(id)) continue;
      entry.minutes[id] = Math.max(num(entry.minutes[id]), Math.max(0, num(value)));
    }
    const doneAt = day.doneAt && typeof day.doneAt === "object" && !Array.isArray(day.doneAt) ? day.doneAt : {};
    for (const [id, value] of Object.entries(doneAt)) {
      if (allowed && !allowed.has(id)) continue;
      entry.doneAt[id] = Math.max(num(entry.doneAt[id]), num(value));
    }
    if (isLocal) {
      entry.note = mergeText(day.note, entry.note);
      entry.diary = mergeText(day.diary, entry.diary);
      if (str(day.mood)) entry.mood = str(day.mood);
    } else {
      entry.note = mergeText(entry.note, day.note);
      entry.diary = mergeText(entry.diary, day.diary);
      if (!entry.mood && str(day.mood)) entry.mood = str(day.mood);
    }
  };
  for (const day of arr(serverDays)) add(day, false);
  for (const day of arr(localDays)) add(day, true);
  // Tombstones: an untick recorded after the tick wins over the other device's tick.
  const untickAt = new Map();
  for (const u of arr(unticked)) {
    if (!u || typeof u !== "object" || !str(u.date) || !str(u.id)) continue;
    const key = `${str(u.date)}|${str(u.id)}`;
    untickAt.set(key, Math.max(num(untickAt.get(key)), num(u.at)));
  }
  const days = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  for (const day of days) {
    day.done = day.done.filter((id) => {
      const at = untickAt.get(`${day.date}|${id}`);
      return at === undefined || num(day.doneAt[id]) > at;
    });
    day.totalMinutes = day.done.reduce((sum, id) => sum + num(day.minutes[id]), 0);
  }
  return days;
}

function mergeById(localList, serverList) {
  const byKey = new Map();
  const order = [];
  const keyOf = (item) => str(item?.id) || `${str(item?.title)}|${str(item?.date)}`;
  const add = (item, isLocal) => {
    if (!item || typeof item !== "object") return;
    const key = keyOf(item);
    if (!key || key === "|") return;
    const existing = byKey.get(key);
    if (!existing) {
      const copy = { ...clone(item), done: !!item.done };
      byKey.set(key, copy);
      order.push(key);
      return;
    }
    existing.done = !!existing.done || !!item.done;
    if (item.done && str(item.completedAt) && str(item.completedAt) > str(existing.completedAt)) {
      existing.completedAt = str(item.completedAt);
    }
    if (!existing.done) delete existing.completedAt;
    if (isLocal) {
      if (str(item.title)) existing.title = item.title;
      if (str(item.date)) existing.date = item.date;
    } else {
      if (!str(existing.title) && str(item.title)) existing.title = item.title;
      if (!str(existing.date) && str(item.date)) existing.date = item.date;
    }
  };
  for (const item of arr(localList)) add(item, true);
  for (const item of arr(serverList)) add(item, false);
  return order.map((key) => byKey.get(key));
}

export function mergeMilestones(a, b) {
  return mergeById(a, b);
}

export function mergeTopics(a, b) {
  return mergeById(a, b);
}

export function mergeBlocks(localBlocks, serverBlocks, removedIds = new Set()) {
  const byId = new Map();
  const order = [];
  const add = (block, overwrite) => {
    if (!block || typeof block !== "object" || !str(block.id)) return;
    const id = str(block.id);
    if (removedIds.has(id)) return;
    if (!byId.has(id)) {
      byId.set(id, { id, title: str(block.title), minutes: num(block.minutes) });
      order.push(id);
    } else if (overwrite) {
      const existing = byId.get(id);
      if (str(block.title)) existing.title = str(block.title);
      if (num(block.minutes) > 0) existing.minutes = num(block.minutes);
    }
  };
  for (const block of arr(serverBlocks)) add(block, false);
  for (const block of arr(localBlocks)) add(block, true);
  return order.map((id) => byId.get(id));
}

export function mergeIelts(a, b) {
  if (!a && !b) return null;
  if (!a) return clone(b);
  if (!b) return clone(a);
  const scoreKey = (s) => [str(s?.date), num(s?.listening), num(s?.reading), num(s?.writing), num(s?.speaking)].join("|");
  const scores = [];
  const seenScores = new Set();
  for (const score of [...arr(a.scores), ...arr(b.scores)]) {
    if (!score || typeof score !== "object") continue;
    const key = scoreKey(score);
    if (seenScores.has(key)) continue;
    seenScores.add(key);
    scores.push(clone(score));
  }
  scores.sort((x, y) => str(x.date).localeCompare(str(y.date)));
  const vocabByWord = new Map();
  for (const word of [...arr(b.vocab), ...arr(a.vocab)]) {
    if (!word || typeof word !== "object" || !str(word.word).trim()) continue;
    const key = str(word.word).trim().toLowerCase();
    const existing = vocabByWord.get(key);
    if (!existing) {
      vocabByWord.set(key, clone(word));
      continue;
    }
    const levelDiff = num(word.srsLevel) - num(existing.srsLevel);
    const reviewDiff = str(word.nextReview).localeCompare(str(existing.nextReview));
    const winner = levelDiff > 0 || (levelDiff === 0 && reviewDiff > 0) ? word : existing;
    const loser = winner === word ? existing : word;
    const merged = { ...clone(loser), ...clone(winner) };
    for (const [field, value] of Object.entries(loser)) {
      if ((merged[field] === "" || merged[field] == null) && value !== "" && value != null) merged[field] = value;
    }
    vocabByWord.set(key, merged);
  }
  const errors = [];
  const seenErrors = new Set();
  for (const err of [...arr(a.errors), ...arr(b.errors)]) {
    if (!err || typeof err !== "object") continue;
    const correction = str(err.correction) || str(err.correct);
    const key = `${str(err.mistake).trim().toLowerCase()}|${correction.trim().toLowerCase()}`;
    if (key === "|" || seenErrors.has(key)) continue;
    seenErrors.add(key);
    errors.push(clone(err));
  }
  const grammar = {};
  for (const source of [b.grammar, a.grammar]) {
    if (!source || typeof source !== "object" || Array.isArray(source)) continue;
    for (const [topic, value] of Object.entries(source)) {
      grammar[topic] = Math.max(num(grammar[topic]), num(value));
    }
  }
  return {
    ...clone(b),
    ...clone(a),
    target: clone(a.target || b.target || null),
    scores,
    vocab: [...vocabByWord.values()],
    errors,
    grammar,
  };
}

export function mergeGoal(local, server) {
  const a = local && typeof local === "object" ? local : {};
  const b = server && typeof server === "object" ? server : {};
  const removedById = new Map();
  for (const r of [...arr(b.removedBlocks), ...arr(a.removedBlocks)]) {
    if (!r || typeof r !== "object" || !str(r.id)) continue;
    const prev = removedById.get(str(r.id));
    if (!prev || num(r.at) > num(prev.at)) removedById.set(str(r.id), { id: str(r.id), at: num(r.at) });
  }
  const removedBlocks = [...removedById.values()];
  const untickedByKey = new Map();
  for (const u of [...arr(b.unticked), ...arr(a.unticked)]) {
    if (!u || typeof u !== "object" || !str(u.date) || !str(u.id)) continue;
    const key = `${str(u.date)}|${str(u.id)}`;
    const prev = untickedByKey.get(key);
    if (!prev || num(u.at) > num(prev.at)) untickedByKey.set(key, { date: str(u.date), id: str(u.id), at: num(u.at) });
  }
  const unticked = [...untickedByKey.values()];
  const blocks = mergeBlocks(a.blocks, b.blocks, new Set(removedBlocks.map((r) => r.id)));
  const pick = (field) => (a[field] !== undefined && a[field] !== "" && a[field] !== null ? a[field] : b[field]);
  return {
    ...clone(b),
    ...clone(a),
    _id: b._id || a._id,
    id: b.id || a.id,
    user: b.user || a.user,
    createdAt: b.createdAt || a.createdAt,
    updatedAt: b.updatedAt || a.updatedAt,
    title: pick("title"),
    category: pick("category"),
    description: pick("description"),
    color: pick("color"),
    icon: pick("icon"),
    startDate: pick("startDate"),
    endDate: pick("endDate"),
    dailyTargetMinutes: num(a.dailyTargetMinutes) > 0 ? num(a.dailyTargetMinutes) : num(b.dailyTargetMinutes),
    archived: a.archived !== undefined ? !!a.archived : !!b.archived,
    blocks,
    days: mergeDays(a.days, b.days, blocks.map((block) => block.id), unticked),
    removedBlocks,
    unticked,
    milestones: mergeMilestones(a.milestones, b.milestones),
    topics: mergeTopics(a.topics, b.topics),
    ielts: mergeIelts(a.ielts, b.ielts),
  };
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const capStr = (v, max) => str(v).slice(0, max);

export function sanitizeDays(days) {
  if (!Array.isArray(days)) return { ok: false, error: "Days data is not valid." };
  if (days.length > 1500) return { ok: false, error: "Too many days in this goal." };
  const byDate = new Map();
  for (const day of days) {
    if (!day || typeof day !== "object" || !DATE_RE.test(str(day.date))) continue;
    const minutes = {};
    const rawMinutes = day.minutes && typeof day.minutes === "object" && !Array.isArray(day.minutes) ? day.minutes : {};
    for (const [id, value] of Object.entries(rawMinutes).slice(0, 50)) {
      minutes[String(id).slice(0, 100)] = Math.min(1440, Math.max(0, num(value)));
    }
    const doneAt = {};
    const rawDoneAt = day.doneAt && typeof day.doneAt === "object" && !Array.isArray(day.doneAt) ? day.doneAt : {};
    for (const [id, value] of Object.entries(rawDoneAt).slice(0, 50)) {
      doneAt[String(id).slice(0, 100)] = Math.max(0, num(value));
    }
    const clean = {
      date: str(day.date),
      doneAt,
      done: [...new Set(arr(day.done).map((id) => String(id).slice(0, 100)))].slice(0, 50),
      minutes,
      totalMinutes: 0,
      note: capStr(day.note, 5000),
      mood: capStr(day.mood, 40),
      diary: capStr(day.diary, 10000),
    };
    clean.totalMinutes = clean.done.reduce((sum, id) => sum + num(minutes[id]), 0);
    const existing = byDate.get(clean.date);
    byDate.set(clean.date, existing ? mergeDays([clean], [existing])[0] : clean);
  }
  return { ok: true, days: [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)) };
}

function sanitizeTitledList(list, label, max) {
  if (!Array.isArray(list)) return { ok: false, error: `${label} data is not valid.` };
  if (list.length > max) return { ok: false, error: `Too many ${label.toLowerCase()} in this goal.` };
  const clean = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const title = capStr(item.title, 300).trim();
    if (!title) continue;
    clean.push({
      id: capStr(item.id, 100) || `${label.toLowerCase()}-${clean.length + 1}`,
      title,
      ...(label === "Milestones" ? {
        date: DATE_RE.test(str(item.date)) ? str(item.date) : "",
        ...(item.done && DATE_RE.test(str(item.completedAt)) ? { completedAt: str(item.completedAt) } : {}),
      } : {}),
      done: !!item.done,
    });
  }
  return { ok: true, items: clean };
}

export function sanitizeMilestones(list) {
  const result = sanitizeTitledList(list, "Milestones", 200);
  return result.ok ? { ok: true, milestones: result.items } : result;
}

export function sanitizeTopics(list) {
  const result = sanitizeTitledList(list, "Topics", 500);
  return result.ok ? { ok: true, topics: result.items } : result;
}

export function sanitizeIelts(ielts) {
  if (ielts === null || ielts === undefined) return { ok: true, ielts: null };
  if (typeof ielts !== "object" || Array.isArray(ielts)) return { ok: false, error: "IELTS data is not valid." };
  let size = 0;
  try { size = JSON.stringify(ielts).length; } catch { return { ok: false, error: "IELTS data is not valid." }; }
  if (size > 750000) return { ok: false, error: "IELTS data is too large." };
  const clean = clone(ielts);
  if (Array.isArray(clean.scores)) clean.scores = clean.scores.slice(0, 300);
  if (Array.isArray(clean.vocab)) clean.vocab = clean.vocab.slice(0, 3000);
  if (Array.isArray(clean.errors)) clean.errors = clean.errors.slice(0, 3000);
  if (clean.grammar && typeof clean.grammar === "object" && !Array.isArray(clean.grammar)) {
    for (const topic of Object.keys(clean.grammar).slice(0, 50)) {
      clean.grammar[topic] = Math.min(100, Math.max(0, num(clean.grammar[topic])));
    }
  }
  return { ok: true, ielts: clean };
}

export function sanitizeTombstones(removedBlocks, unticked) {
  const removed = [];
  for (const r of arr(removedBlocks).slice(0, 500)) {
    if (!r || typeof r !== "object" || !str(r.id)) continue;
    removed.push({ id: capStr(r.id, 100), at: Math.max(0, num(r.at)) });
  }
  const untick = [];
  for (const u of arr(unticked).slice(0, 2000)) {
    if (!u || typeof u !== "object" || !DATE_RE.test(str(u.date)) || !str(u.id)) continue;
    untick.push({ date: str(u.date), id: capStr(u.id, 100), at: Math.max(0, num(u.at)) });
  }
  return { removedBlocks: removed, unticked: untick };
}
