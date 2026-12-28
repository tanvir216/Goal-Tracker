export function dateStrInTimezone(timezone = "Asia/Dhaka", date = new Date()) {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
    }).format(date);
  } catch {
    return dateStr(date);
  }
}
export const dateStr = (d = new Date()) => {
  const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 10);
};
export const addDays = (str, n) => { const d = new Date(str + "T12:00:00"); d.setDate(d.getDate() + n); return dateStr(d); };
export const dayMinutes = (goal, date) => goal.days?.find((d) => d.date === date)?.totalMinutes || 0;

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
export function bnDigits(value, lang) {
  const s = String(value ?? "");
  if (lang !== "bn") return s;
  return s.replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
}

const BN_MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function fmtDate(str, lang) {
  if (!str || typeof str !== "string") return bnDigits(str || "-", lang);
  const m = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return bnDigits(str, lang);
  const [, y, mo, d] = m;
  const month = Number(mo) - 1;
  if (month < 0 || month > 11) return bnDigits(str, lang);
  if (lang === "bn") return `${bnDigits(Number(d), lang)} ${BN_MONTHS[month]} ${bnDigits(y, lang)}`;
  return `${Number(d)} ${EN_MONTHS[month]} ${y}`;
}

const BN_MONTHS_SHORT = ["জানু", "ফেব্রু", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টে", "অক্টো", "নভে", "ডিসে"];
export function fmtMonth(str, lang, short = false) {
  const m = String(str || "").match(/^(\d{4})-(\d{2})/);
  if (!m) return "";
  const month = Number(m[2]) - 1;
  if (month < 0 || month > 11) return "";
  if (lang === "bn") return short ? BN_MONTHS_SHORT[month] : BN_MONTHS[month];
  return EN_MONTHS[month];
}

export function fmtMinutes(min, lang) {
  const n = Math.round(Number(min) || 0);
  return lang === "bn" ? `${bnDigits(n, lang)} মিনিট` : `${n} min`;
}

export const fmtHours = (min, lang) => {
  const n = Number(min) || 0;
  const v = (n / 60).toFixed(n % 60 === 0 ? 0 : 1);
  if (lang === "bn") return `${bnDigits(v, lang)} ঘণ্টা`;
  return `${v} ${Number(v) === 1 ? "hour" : "hours"}`;
};

export function isRestDay(str, restDays = []) {
  if (!str || !Array.isArray(restDays) || !restDays.length) return false;
  return restDays.includes(new Date(str + "T12:00:00").getDay());
}

export function minutesBetween(goals, from, to) {
  let total = 0;
  for (const g of goals || []) for (const d of g.days || []) if (d.date >= from && d.date <= to) total += d.totalMinutes || 0;
  return total;
}

// সপ্তাহের শুরু সব জায়গায় একটাই: রবিবার (বাংলাদেশের সপ্তাহ)।
export const WEEK_START_DAY = 0; // Sunday
export function weekStartOf(str) {
  const d = new Date(str + "T12:00:00");
  return addDays(str, -((d.getDay() - WEEK_START_DAY + 7) % 7));
}
export function weekRange(offsetWeeks = 0, baseStr) {
  const from = addDays(weekStartOf(baseStr || dateStr()), offsetWeeks * 7);
  return { from, to: addDays(from, 6) };
}

const activeGoals = (goals) => (goals || []).filter((g) => g && !g.archived);

export function streak(goals, restDays = [], today = dateStr()) {
  const active = activeGoals(goals);
  let count = 0;
  let cursor = today;
  for (let guard = 0; guard < 3660; guard++) {
    if (isRestDay(cursor, restDays)) { cursor = addDays(cursor, -1); continue; }
    if (minutesBetween(active, cursor, cursor) > 0) { count++; cursor = addDays(cursor, -1); continue; }
    if (cursor === today) { cursor = addDays(cursor, -1); continue; }
    break;
  }
  return count;
}

function filteredTicks(goal, uptoDate) {
  const ids = new Set((goal.blocks || []).map((b) => b.id));
  if (!ids.size) return 0;
  let ticks = 0;
  for (const d of goal.days || []) {
    if (uptoDate && d.date > uptoDate) continue;
    ticks += new Set((d.done || []).filter((id) => ids.has(id))).size;
  }
  return ticks;
}

export function goalProgress(goal, restDays = [], today = dateStr()) {
  if (!goal) return 0;
  const totalBlocks = goal.blocks?.length || 0;
  if (!goal.startDate || !totalBlocks) {
    const ids = new Set((goal.blocks || []).map((b) => b.id));
    const doneDays = (goal.days || []).filter((d) => (d.done || []).some((id) => ids.has(id))).length;
    return Math.min(100, doneDays * 2);
  }
  const elapsedEnd = goal.endDate && goal.endDate < today ? goal.endDate : today;
  if (elapsedEnd < goal.startDate) return 0;
  let expectedDays = 0;
  for (let d = goal.startDate, guard = 0; d <= elapsedEnd && guard < 3660; d = addDays(d, 1), guard++) {
    if (!isRestDay(d, restDays)) expectedDays++;
  }
  const numerator = filteredTicks(goal, today);
  const denominator = expectedDays * totalBlocks;
  if (!denominator) return numerator > 0 ? 100 : 0;
  return Math.min(100, Math.round((numerator / denominator) * 100));
}

export function daysLeft(goal, today = dateStr()) {
  if (!goal?.endDate) return null;
  const end = Date.parse(goal.endDate + "T00:00:00Z");
  const start = Date.parse(today + "T00:00:00Z");
  if (Number.isNaN(end) || Number.isNaN(start)) return null;
  return Math.round((end - start) / 86400000);
}

export function badges(goals, restDays = []) {
  const active = activeGoals(goals);
  const totalMin = minutesBetween(active, "2000-01-01", "2999-01-01");
  const s = streak(active, restDays);
  const doneTicks = active.reduce((sum, g) => sum + filteredTicks(g), 0);
  return [
    { icon: "🌱", bn: "প্রথম পদক্ষেপ", en: "First step", got: doneTicks >= 1 },
    { icon: "🔥", bn: "৭ দিনের ধারা", en: "7-day streak", got: s >= 7 },
    { icon: "⭐", bn: "৩০ দিনের ধারা", en: "30-day streak", got: s >= 30 },
    { icon: "⏰", bn: "১০ ঘণ্টা কাজ", en: "10 hours done", got: totalMin >= 600 },
    { icon: "🏆", bn: "১০০ ঘণ্টা কাজ", en: "100 hours done", got: totalMin >= 6000 },
    { icon: "✅", bn: "১০০টি কাজ শেষ", en: "100 tasks done", got: doneTicks >= 100 },
  ];
}

export const SRS_INTERVALS = [1, 3, 7, 14, 30, 60];
export function srsNext(level, known) {
  const current = Math.max(0, Math.min(SRS_INTERVALS.length - 1, Math.round(Number(level) || 0)));
  if (!known) return { level: 0, days: 1 };
  const next = Math.min(SRS_INTERVALS.length - 1, current + 1);
  return { level: next, days: SRS_INTERVALS[next] };
}

const planId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export function autoPlanMilestones(category, startDate, endDate, lang) {
  if (!startDate || !endDate || endDate < startDate) return [];
  const totalDays = Math.max(0, Math.round((new Date(endDate + "T12:00:00") - new Date(startDate + "T12:00:00")) / 86400000));
  const at = (fraction) => addDays(startDate, Math.min(totalDays, Math.round(totalDays * fraction)));
  const bn = lang === "bn";
  const phases = category === "ielts"
    ? [
        [0.03, "Baseline Test — বর্তমান অবস্থা যাচাই", "Baseline test — check where you stand"],
        [0.22, "ভিত্তি তৈরি — Grammar ও Vocabulary", "Foundation — grammar and vocabulary"],
        [0.42, "Listening ও Reading দক্ষতা", "Listening and Reading skills"],
        [0.6, "Writing উন্নয়ন", "Writing development"],
        [0.76, "Speaking ও সমন্বিত অনুশীলন", "Speaking and integrated practice"],
        [0.92, "পরীক্ষার মানের Mock Test", "Exam-level mock tests"],
        [1, "শেষ Review ও মূল পরীক্ষা", "Final review and the exam"],
      ]
    : [
        [0.25, `প্রথম ধাপ শেষ (${bnDigits(25, lang)}%)`, "Phase 1 complete (25%)"],
        [0.5, `অর্ধেক পথ শেষ (${bnDigits(50, lang)}%)`, "Halfway there (50%)"],
        [0.75, `তৃতীয় ধাপ শেষ (${bnDigits(75, lang)}%)`, "Phase 3 complete (75%)"],
        [1, `লক্ষ্য পূরণ (${bnDigits(100, lang)}%)`, "Goal complete (100%)"],
      ];
  return phases.map(([fraction, titleBn, titleEn]) => ({
    id: planId() + Math.round(fraction * 100),
    title: bn ? titleBn : titleEn,
    date: fraction >= 1 ? endDate : at(fraction),
    done: false,
  }));
}
