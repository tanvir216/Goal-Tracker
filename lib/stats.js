export const dateStr = (d = new Date()) => {
  const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 10);
};
export const addDays = (str, n) => { const d = new Date(str + "T12:00:00"); d.setDate(d.getDate() + n); return dateStr(d); };
export const dayMinutes = (goal, date) => goal.days?.find((d) => d.date === date)?.totalMinutes || 0;
export function minutesBetween(goals, from, to) {
  let total = 0;
  for (const g of goals) for (const d of g.days || []) if (d.date >= from && d.date <= to) total += d.totalMinutes || 0;
  return total;
}
export function weekRange(offsetWeeks = 0) {
  const today = new Date(); const day = (today.getDay() + 6) % 7; // Monday = 0
  const monday = new Date(today); monday.setDate(today.getDate() - day + offsetWeeks * 7);
  const from = dateStr(monday); return { from, to: addDays(from, 6) };
}
export function streak(goals) {
  let count = 0; let cursor = dateStr();
  if (minutesBetween(goals, cursor, cursor) === 0) cursor = addDays(cursor, -1);
  while (minutesBetween(goals, cursor, cursor) > 0) { count++; cursor = addDays(cursor, -1); }
  return count;
}
export const fmtHours = (min) => `${(min / 60).toFixed(min % 60 === 0 ? 0 : 1)}h`;
export function goalProgress(goal) {
  const totalBlocks = (goal.blocks?.length || 0);
  if (!goal.startDate || !goal.endDate || !totalBlocks) {
    const doneDays = (goal.days || []).filter((d) => (d.done || []).length).length;
    return Math.min(100, doneDays * 2);
  }
  const totalDays = Math.max(1, Math.round((new Date(goal.endDate) - new Date(goal.startDate)) / 86400000) + 1);
  const doneTicks = (goal.days || []).reduce((s, d) => s + (d.done?.length || 0), 0);
  return Math.min(100, Math.round((doneTicks / (totalDays * totalBlocks)) * 100));
}
export function daysLeft(goal) {
  if (!goal.endDate) return null;
  return Math.ceil((new Date(goal.endDate + "T23:59:59") - new Date()) / 86400000);
}
export function badges(goals) {
  const totalMin = minutesBetween(goals, "2000-01-01", "2999-01-01");
  const s = streak(goals);
  const doneTicks = goals.reduce((sum, g) => sum + (g.days || []).reduce((a, d) => a + (d.done?.length || 0), 0), 0);
  return [
    { icon: "🌱", bn: "প্রথম পদক্ষেপ", en: "First step", got: doneTicks >= 1 },
    { icon: "🔥", bn: "৭ দিনের ধারা", en: "7-day streak", got: s >= 7 },
    { icon: "⭐", bn: "৩০ দিনের ধারা", en: "30-day streak", got: s >= 30 },
    { icon: "⏰", bn: "১০ ঘণ্টা কাজ", en: "10 hours done", got: totalMin >= 600 },
    { icon: "🏆", bn: "১০০ ঘণ্টা কাজ", en: "100 hours done", got: totalMin >= 6000 },
    { icon: "✅", bn: "১০০টি কাজ শেষ", en: "100 tasks done", got: doneTicks >= 100 },
  ];
}
