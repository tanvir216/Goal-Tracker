export const MAX_TASKS = 20;
export const MIN_TASK_MINUTES = 1;
export const MAX_TASK_MINUTES = 600;
export const MAX_TASK_TITLE = 80;

const MESSAGES = {
  bn: {
    notList: "কাজের তালিকা ঠিক নেই। আবার চেষ্টা করুন।",
    empty: "কমপক্ষে ১টা কাজ থাকতেই হবে।",
    tooMany: `সর্বোচ্চ ${MAX_TASKS}টা কাজ রাখা যাবে।`,
    title: "প্রতিটা কাজের নাম লিখুন।",
    titleLong: `কাজের নাম সর্বোচ্চ ${MAX_TASK_TITLE} অক্ষর হতে পারবে।`,
    minutes: `প্রতিটা কাজের মিনিট ${MIN_TASK_MINUTES}–${MAX_TASK_MINUTES}-এর মধ্যে হতে হবে।`,
    duplicate: "একই কাজ দুইবার আছে। একটা মুছে আবার চেষ্টা করুন।",
  },
  en: {
    notList: "The task list is not valid. Please try again.",
    empty: "At least 1 task must remain.",
    tooMany: `You can keep at most ${MAX_TASKS} tasks.`,
    title: "Please write a name for every task.",
    titleLong: `A task name can be at most ${MAX_TASK_TITLE} characters.`,
    minutes: `Minutes for each task must be between ${MIN_TASK_MINUTES} and ${MAX_TASK_MINUTES}.`,
    duplicate: "The same task appears twice. Remove one and try again.",
  },
};

export function validateBlocks(blocks, lang = "en") {
  const msg = MESSAGES[lang] || MESSAGES.en;
  if (!Array.isArray(blocks)) return { ok: false, error: msg.notList };
  if (blocks.length < 1) return { ok: false, error: msg.empty };
  if (blocks.length > MAX_TASKS) return { ok: false, error: msg.tooMany };
  const seen = new Set();
  const clean = [];
  for (const block of blocks) {
    const id = typeof block?.id === "string" ? block.id.trim() : "";
    const title = typeof block?.title === "string" ? block.title.trim() : "";
    const minutes = Math.round(Number(block?.minutes));
    if (!id) return { ok: false, error: msg.notList };
    if (seen.has(id)) return { ok: false, error: msg.duplicate };
    seen.add(id);
    if (!title) return { ok: false, error: msg.title };
    if (title.length > MAX_TASK_TITLE) return { ok: false, error: msg.titleLong };
    if (!Number.isFinite(minutes) || minutes < MIN_TASK_MINUTES || minutes > MAX_TASK_MINUTES) {
      return { ok: false, error: msg.minutes };
    }
    clean.push({ id, title, minutes });
  }
  return { ok: true, blocks: clean, totalMinutes: clean.reduce((s, b) => s + b.minutes, 0) };
}
