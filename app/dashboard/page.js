"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import TopBar from "@/components/TopBar";
import IeltsPanel from "@/components/IeltsPanel";
import { useLang } from "@/components/Providers";
import { t } from "@/lib/i18n";
import { TEMPLATES, emptyIelts, uid } from "@/lib/templates";
import { dateStr, addDays, minutesBetween, weekRange, streak, fmtHours, goalProgress, daysLeft, badges } from "@/lib/stats";


function SummitCheck({ checked, onChange, children }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} aria-pressed={checked} className="flex min-w-0 items-center gap-3 text-left">
      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border-2 text-sm font-black transition ${checked ? "border-lime-400 bg-lime-400 text-[#16260a] shadow-glow" : "border-lime-300/40 bg-black/30 text-transparent hover:border-lime-300"}`}>✓</span>
      <span className="min-w-0 text-white">{children}</span>
    </button>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const { lang } = useLang();
  const [user, setUser] = useState(null);
  const [goals, setGoals] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState("");
  const [copied, setCopied] = useState(false);
  const [timer, setTimer] = useState({ seconds: 25 * 60, running: false });
  const saveTimers = useRef({});
  const [isOpen, setIsOpen] = useState(false);
  const onOpen = () => setIsOpen(true);
  const [draft, setDraft] = useState({ template: "ielts", title: "", startDate: dateStr(), endDate: "" });
  const [newMilestone, setNewMilestone] = useState("");
  const today = dateStr();

  useEffect(() => {
    (async () => {
      const me = await fetch("/api/auth/me").then((r) => r.json()).catch(() => ({}));
      if (!me.user) { router.push("/login"); return; }
      setUser(me.user);
      const cached = localStorage.getItem(`goal-tracker-cache-${me.user.email}`);
      if (cached) { try { const g = JSON.parse(cached); setGoals(g); if (g[0]) setActiveId(g[0]._id); } catch {} }
      const data = await fetch("/api/goals").then((r) => r.json()).catch(() => ({ goals: [] }));
      setGoals(data.goals || []);
      if (data.goals?.[0]) setActiveId((prev) => prev || data.goals[0]._id);
      setLoading(false);
    })();
  }, [router]);

  useEffect(() => {
    if (user && goals.length) localStorage.setItem(`goal-tracker-cache-${user.email}`, JSON.stringify(goals));
  }, [goals, user]);

  useEffect(() => {
    if (!timer.running) return;
    const id = setInterval(() => setTimer((s) => ({ ...s, seconds: Math.max(0, s.seconds - 1), running: s.seconds > 1 })), 1000);
    return () => clearInterval(id);
  }, [timer.running]);

  const persist = useCallback((goal) => {
    setSaveState(t(lang, "saving"));
    clearTimeout(saveTimers.current[goal._id]);
    saveTimers.current[goal._id] = setTimeout(async () => {
      await fetch(`/api/goals/${goal._id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(goal) });
      setSaveState(`${t(lang, "save")} · ${new Date().toLocaleTimeString()}`);
    }, 600);
  }, [lang]);

  const updateGoal = useCallback((next) => {
    setGoals((prev) => prev.map((g) => (g._id === next._id ? next : g)));
    persist(next);
  }, [persist]);

  const active = goals.find((g) => g._id === activeId) || goals[0];
  const week = weekRange(0), prevWeek = weekRange(-1);
  const weekMin = minutesBetween(goals, week.from, week.to);
  const prevMin = minutesBetween(goals, prevWeek.from, prevWeek.to);
  const monthMin = minutesBetween(goals, today.slice(0, 8) + "01", today);
  const todayMin = minutesBetween(goals, today, today);
  const bestDay = useMemo(() => {
    let best = { date: "-", min: 0 };
    for (let i = 0; i < 7; i++) {
      const d = addDays(week.from, i); const m = minutesBetween(goals, d, d);
      if (m > best.min) best = { date: d, min: m };
    }
    return best;
  }, [goals, week.from]);

  async function createGoal(onClose) {
    const tpl = TEMPLATES.find((x) => x.key === draft.template) || TEMPLATES[6];
    const blocks = tpl.blocks();
    const body = {
      title: draft.title.trim() || (lang === "bn" ? tpl.titleBn : tpl.titleEn),
      category: tpl.key, icon: tpl.icon, color: tpl.color,
      description: lang === "bn" ? tpl.descBn : tpl.descEn,
      startDate: draft.startDate, endDate: draft.endDate,
      dailyTargetMinutes: blocks.reduce((s, b) => s + b.minutes, 0),
      blocks, milestones: tpl.milestones(), ielts: tpl.key === "ielts" ? emptyIelts() : null,
    };
    const r = await fetch("/api/goals", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await r.json();
    if (r.ok) { setGoals((p) => [...p, data.goal]); setActiveId(data.goal._id); onClose(); }
  }

  function todayEntry(goal) {
    return goal.days?.find((d) => d.date === today) || { date: today, done: [], minutes: {}, totalMinutes: 0, note: localStorage.getItem(`goal-note-${goal._id}-${today}`) || "" };
  }
  function setToday(goal, entry) {
    const days = [...(goal.days || []).filter((d) => d.date !== today), entry].sort((a, b) => a.date.localeCompare(b.date));
    localStorage.setItem(`goal-note-${goal._id}-${today}`, entry.note || "");
    updateGoal({ ...goal, days });
  }
  function toggleBlock(goal, block, checked) {
    const entry = { ...todayEntry(goal) };
    entry.done = checked ? [...new Set([...entry.done, block.id])] : entry.done.filter((x) => x !== block.id);
    entry.minutes = { ...entry.minutes, [block.id]: checked ? (entry.minutes[block.id] || block.minutes) : 0 };
    entry.totalMinutes = Object.values(entry.minutes).reduce((s, v) => s + (+v || 0), 0);
    setToday(goal, entry);
  }

  async function exportBackup() {
    const data = await fetch("/api/backup").then((r) => r.json());
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `goal-tracker-backup-${today}.json`; a.click();
  }
  async function importBackup(file) {
    const text = await file.text();
    const r = await fetch("/api/backup", { method: "POST", headers: { "Content-Type": "application/json" }, body: text });
    const data = await r.json();
    if (r.ok) { setGoals(data.goals); alert(`Restore: ${data.created} new, ${data.merged} merged, ${data.skipped} skipped. Old data was not deleted.`); }
    else alert(data.error || "Restore failed.");
  }
  function copySummary() {
    const lines = goals.map((g) => `${g.icon} ${g.title}: ${fmtHours(minutesBetween([g], week.from, week.to))}`).join("\n");
    const text = `📊 ${t(lang, "report")} (${week.from} → ${week.to})\n${t(lang, "totalHours")}: ${fmtHours(weekMin)} (${t(lang, "lastWeek")}: ${fmtHours(prevMin)})\n🔥 ${streak(goals)} ${t(lang, "streak")}\n${lines}`;
    navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000);
  }


  if (loading) {
    return (
      <div className="summit-bg grid min-h-screen place-items-center">
        <div className="text-center">
          <p className="text-5xl">🏔️</p>
          <p className="font-display mt-3 text-lg font-black uppercase tracking-widest text-lime-300">Loading…</p>
        </div>
      </div>
    );
  }

  const entry = active ? todayEntry(active) : null;
  const heatDays = Array.from({ length: 84 }, (_, i) => addDays(today, i - 83));
  const todayPct = active ? Math.min(100, (entry.totalMinutes / Math.max(1, active.dailyTargetMinutes)) * 100) : 0;
  const ring = 2 * Math.PI * 34;

  return (
    <div className="summit-bg relative min-h-screen overflow-hidden">
      <div className="contours pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative">
        <TopBar user={user} />
        <main className="mx-auto w-full max-w-7xl px-4 pb-14 pt-7 sm:px-6">
          <section className="glass-panel relative overflow-hidden rounded-[2.2rem] p-6 sm:p-9">
            <svg className="pointer-events-none absolute -right-8 top-0 hidden h-full w-2/3 opacity-70 md:block" viewBox="0 0 600 260" fill="none" preserveAspectRatio="none" aria-hidden="true">
              <path className="route-line" d="M10 235 C140 150 220 235 330 140 C440 45 520 110 590 30" stroke="#a3e635" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="590" cy="30" r="7" fill="#f59e0b" />
              <circle cx="330" cy="140" r="5" fill="#bef264" />
              <circle cx="10" cy="235" r="5" fill="#bef264" />
            </svg>
            <div className="relative flex flex-wrap items-center gap-6">
              <div className="min-w-0 flex-1">
                <span className="kicker">
                  <span className="pulse-dot h-2 w-2 rounded-full bg-lime-400" />
                  {t(lang, "welcome")}, {user?.name} 👋
                </span>
                <h1 className="headline mt-4 max-w-2xl text-4xl text-white sm:text-5xl">
                  {lang === "bn" ? <>আজকের ধাপ, <span className="lime">চূড়ার দিকে</span></> : <>Today&apos;s step <span className="lime">to the summit</span></>}
                </h1>
                <p className="mt-3 text-sm font-semibold text-lime-50/75">
                  {saveState || (lang === "bn" ? "Data Browser + Server দুই জায়গাতেই Save থাকে" : "Data is saved in your browser and on the server")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative h-24 w-24 shrink-0">
                  <svg viewBox="0 0 84 84" className="h-24 w-24 -rotate-90">
                    <circle cx="42" cy="42" r="34" fill="none" stroke="rgba(163,230,53,0.15)" strokeWidth="9" />
                    <circle cx="42" cy="42" r="34" fill="none" stroke="#a3e635" strokeWidth="9" strokeLinecap="round" strokeDasharray={ring} strokeDashoffset={ring * (1 - todayPct / 100)} />
                  </svg>
                  <div className="absolute inset-0 grid place-items-center text-center">
                    <div>
                      <p className="font-display text-xl font-black text-white">{Math.round(todayPct)}%</p>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-lime-200/80">{t(lang, "todayTotal")}</p>
                    </div>
                  </div>
                </div>
                {[[`🔥 ${streak(goals)}`, t(lang, "streak")], [fmtHours(todayMin), t(lang, "todayTotal")], [fmtHours(weekMin), t(lang, "thisWeek")]].map(([v, l]) => (
                  <div key={l} className="min-w-28 rounded-3xl border border-lime-300/20 bg-black/30 px-5 py-4 text-center">
                    <p className="font-display text-2xl font-black text-lime-300">{v}</p>
                    <p className="mt-0.5 text-[11px] font-bold uppercase tracking-widest text-lime-50/70">{l}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <h2 className="headline text-3xl text-white">{t(lang, "goals")}</h2>
            <span className="rounded-full border border-lime-300/30 bg-lime-400/10 px-3 py-1 text-xs font-black text-lime-200">{goals.length}</span>
            <button onClick={onOpen} className="lime-btn ml-auto rounded-full px-6 py-3 font-display text-sm font-black uppercase tracking-wide">
              + {t(lang, "newGoal")}
            </button>
          </div>
          <div className="mt-4 flex gap-4 overflow-x-auto pb-3">
            {goals.map((g) => {
              const isActive = active?._id === g._id;
              return (
                <button
                  key={g._id}
                  onClick={() => setActiveId(g._id)}
                  className={`panel panel-hover relative w-72 shrink-0 overflow-hidden rounded-[1.8rem] p-5 text-left ${isActive ? "!border-lime-400/70 shadow-glow" : ""}`}
                >
                  <span className="absolute -right-4 -top-7 select-none text-[6rem] opacity-[0.08]" aria-hidden="true">{g.icon}</span>
                  <span className="grid h-12 w-12 place-items-center rounded-2xl border border-lime-300/30 bg-lime-400/10 text-2xl">{g.icon}</span>
                  <p className="font-display mt-3 truncate text-lg font-black uppercase text-white">{g.title}</p>
                  <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gradient-to-r from-lime-600 to-lime-300 transition-all" style={{ width: `${goalProgress(g)}%` }} />
                  </div>
                  <p className="mt-2 text-xs font-bold text-lime-200/85">
                    {goalProgress(g)}% {t(lang, "progress")}{daysLeft(g) !== null ? ` · ${daysLeft(g)} ${t(lang, "daysLeft")}` : ""}
                  </p>
                  {isActive && <span className="mt-3 inline-block rounded-full bg-lime-400 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-[#16260a]">● {lang === "bn" ? "চলমান" : "Active"}</span>}
                </button>
              );
            })}
            {!goals.length && (
              <div className="glass-panel w-full rounded-[1.8rem] p-8 text-center">
                <p className="text-5xl">🏔️</p>
                <p className="font-display mt-3 text-2xl font-black uppercase text-white">
                  {lang === "bn" ? "এখনো কোনো Goal নেই" : "No goals yet"}
                </p>
                <p className="mx-auto mt-1 max-w-md text-sm text-lime-50/75">
                  {lang === "bn" ? "নিচের যেকোনো একটায় Click করলেই সেই Goal তৈরি শুরু হয়ে যাবে।" : "Click any peak below and that goal setup opens right away."}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                  {TEMPLATES.map((tpl) => (
                    <button key={tpl.key} onClick={() => { setDraft({ ...draft, template: tpl.key }); onOpen(); }}
                      className="ghost-btn rounded-full px-5 py-3 font-display text-sm font-black">
                      {tpl.icon} {lang === "bn" ? tpl.titleBn : tpl.titleEn}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {active && (
            <div className="mt-3 grid items-start gap-4 lg:grid-cols-[1.55fr_1fr]">
              <section className="panel rounded-[2rem] p-6">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="font-display text-xl font-black uppercase text-white">{active.icon} {active.title}</h3>
                  <span className="rounded-full bg-lime-400 px-3 py-1 text-xs font-black text-[#16260a]">
                    {fmtHours(entry.totalMinutes)} / {fmtHours(active.dailyTargetMinutes)}
                  </span>
                  <button
                    onClick={async () => { if (confirm(lang === "bn" ? "এই Goal মুছে ফেলবেন?" : "Delete this goal?")) { await fetch(`/api/goals/${active._id}`, { method: "DELETE" }); setGoals(goals.filter((g) => g._id !== active._id)); setActiveId(null); } }}
                    className="ml-auto rounded-full border border-red-400/40 bg-red-500/10 px-4 py-1.5 text-sm font-bold text-red-200 transition hover:bg-red-500/20"
                  >
                    {t(lang, "delete")}
                  </button>
                </div>
                <p className="mt-1 text-sm font-bold uppercase tracking-widest text-lime-300">{t(lang, "today")} · {today}</p>
                <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-lime-600 via-lime-400 to-amber-300 transition-all" style={{ width: `${todayPct}%` }} />
                </div>
                <div className="mt-5 grid gap-3">
                  {(active.blocks || []).map((block) => {
                    const done = entry.done.includes(block.id);
                    return (
                      <div key={block.id} className={`flex flex-wrap items-center gap-3 rounded-3xl border px-4 py-3.5 transition ${done ? "border-lime-400/50 bg-lime-400/10" : "border-white/10 bg-black/25"}`}>
                        <SummitCheck checked={done} onChange={(c) => toggleBlock(active, block, c)}>
                          <span className={`font-bold ${done ? "line-through opacity-60" : ""}`}>{block.title}</span>
                        </SummitCheck>
                        <div className="ml-auto flex items-center gap-2">
                          <input
                            type="number"
                            aria-label="minutes"
                            value={String(entry.minutes[block.id] ?? block.minutes)}
                            onChange={(ev) => {
                              const e = { ...entry, minutes: { ...entry.minutes, [block.id]: Number(ev.target.value) || 0 } };
                              e.totalMinutes = Object.values(e.minutes).reduce((s, x) => s + (+x || 0), 0);
                              if (entry.done.includes(block.id)) setToday(active, e);
                            }}
                            className="field !h-11 !w-24 text-center font-bold"
                          />
                          <span className="text-xs font-bold uppercase tracking-wide text-lime-200/80">{t(lang, "minutes")}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-5 w-full">
                  <label htmlFor="today-note" className="field-label">{t(lang, "note")}</label>
                  <textarea
                    id="today-note"
                    value={entry.note || ""}
                    onChange={(ev) => { localStorage.setItem(`goal-note-${active._id}-${today}`, ev.target.value); setToday(active, { ...entry, note: ev.target.value }); }}
                    className="field w-full"
                    placeholder={lang === "bn" ? "আজ কী শিখলেন, কোথায় আটকালেন…" : "What did you learn today, where did you get stuck…"}
                  />
                </div>
                <div className="mt-6 border-t border-lime-300/15 pt-5">
                  <h4 className="font-display text-base font-black uppercase text-white">🏁 {t(lang, "milestones")}</h4>
                  <div className="mt-3 grid gap-2">
                    {(active.milestones || []).map((m) => (
                      <div key={m.id} className={`flex items-center gap-2 rounded-2xl border px-4 py-2.5 ${m.done ? "border-lime-400/40 bg-lime-400/10" : "border-white/10 bg-black/25"}`}>
                        <SummitCheck checked={m.done}
                          onChange={(c) => updateGoal({ ...active, milestones: active.milestones.map((x) => x.id === m.id ? { ...x, done: c } : x) })}>
                          <span className={m.done ? "line-through opacity-60" : ""}>{m.title}{m.date ? ` · ${m.date}` : ""}</span>
                        </SummitCheck>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex w-full gap-2">
                    <input
                      type="text"
                      placeholder={lang === "bn" ? "নতুন Milestone" : "New milestone"}
                      value={newMilestone}
                      onChange={(ev) => setNewMilestone(ev.target.value)}
                      className="field min-w-0 flex-1"
                    />
                    <button
                      disabled={!newMilestone.trim()}
                      onClick={() => { updateGoal({ ...active, milestones: [...(active.milestones || []), { id: uid(), title: newMilestone, date: "", done: false }] }); setNewMilestone(""); }}
                      className="lime-btn h-12 shrink-0 rounded-xl px-5 font-display text-lg font-black disabled:cursor-not-allowed"
                    >
                      +
                    </button>
                  </div>
                </div>
              </section>

              <div className="grid content-start gap-4">
                <section className="glass-panel rounded-[2rem] p-6 text-center">
                  <h3 className="font-display text-base font-black uppercase tracking-wide text-white">⏱️ {t(lang, "focus")}</h3>
                  <p className="font-display mt-3 text-6xl font-black tabular-nums text-lime-300" style={{ textShadow: "0 0 36px rgba(163,230,53,0.45)" }}>
                    {String(Math.floor(timer.seconds / 60)).padStart(2, "0")}:{String(timer.seconds % 60).padStart(2, "0")}
                  </p>
                  <div className="mt-4 flex justify-center gap-2">
                    <button onClick={() => setTimer((s) => ({ ...s, running: !s.running }))} className="lime-btn rounded-full px-7 py-3 font-display text-sm font-black uppercase tracking-wide">
                      {timer.running ? t(lang, "pause") : t(lang, "start")}
                    </button>
                    <button onClick={() => setTimer({ seconds: 25 * 60, running: false })} className="ghost-btn rounded-full px-6 py-3 font-display text-sm font-black uppercase tracking-wide">
                      {t(lang, "reset")}
                    </button>
                  </div>
                  <div className="mt-3 flex justify-center gap-1.5">
                    {[15, 25, 45, 60].map((m) => (
                      <button key={m} onClick={() => setTimer({ seconds: m * 60, running: false })} className="rounded-full border border-lime-300/25 bg-white/5 px-3.5 py-1.5 text-xs font-black text-lime-100 transition hover:bg-lime-400/15">
                        {m}m
                      </button>
                    ))}
                  </div>
                </section>

                <section className="panel rounded-[2rem] p-6">
                  <h3 className="font-display text-base font-black uppercase tracking-wide text-white">🗓️ {t(lang, "heatmap")}</h3>
                  <div className="mt-4 grid grid-cols-12 gap-1.5">
                    {heatDays.map((d) => {
                      const m = minutesBetween(goals, d, d);
                      const bg = m === 0 ? "bg-white/[0.06]" : m < 60 ? "bg-lime-900" : m < 180 ? "bg-lime-600" : "bg-lime-300";
                      return <span key={d} title={`${d}: ${fmtHours(m)}`} className={`aspect-square rounded-md ${bg} ${d === today ? "ring-2 ring-amber-400" : ""}`} />;
                    })}
                  </div>
                  <h3 className="font-display mt-6 text-base font-black uppercase tracking-wide text-white">🏅 {t(lang, "badges")}</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {badges(goals).map((bd) => (
                      <span key={bd.en} className={`rounded-full px-3.5 py-1.5 text-xs font-black ${bd.got ? "bg-gradient-to-r from-amber-400 to-lime-400 text-[#16260a]" : "border border-white/15 bg-white/5 text-lime-50/45"}`}>
                        {bd.icon} {lang === "bn" ? bd.bn : bd.en}
                      </span>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}

          <section className="panel mt-5 rounded-[2rem] p-6 sm:p-7">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="font-display text-xl font-black uppercase text-white">📊 {t(lang, "report")}</h3>
              <span className="rounded-full border border-lime-300/30 bg-lime-400/10 px-3 py-1 text-xs font-black text-lime-200">{week.from} → {week.to}</span>
              <button onClick={copySummary} className="ghost-btn ml-auto rounded-full px-5 py-2.5 text-sm font-black">
                {copied ? t(lang, "copied") : t(lang, "copySummary")}
              </button>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                [t(lang, "thisWeek"), fmtHours(weekMin), true],
                [t(lang, "lastWeek"), `${fmtHours(prevMin)} (${weekMin >= prevMin ? "+" : ""}${fmtHours(weekMin - prevMin)})`, false],
                [t(lang, "monthTotal"), fmtHours(monthMin), false],
                [t(lang, "bestDay"), `${bestDay.date} · ${fmtHours(bestDay.min)}`, false],
              ].map(([label, value, hot]) => (
                <div key={label} className={`rounded-3xl border p-5 ${hot ? "border-lime-400/50 bg-lime-400/10" : "border-white/10 bg-black/25"}`}>
                  <p className="text-[11px] font-black uppercase tracking-[0.2em] text-lime-300">{label}</p>
                  <p className="font-display mt-1.5 text-3xl font-black text-white">{value}</p>
                </div>
              ))}
            </div>
            <p className="mt-6 font-display text-sm font-black uppercase tracking-widest text-white">{t(lang, "perGoal")}</p>
            <div className="mt-3 grid gap-3">
              {goals.map((g) => {
                const m = minutesBetween([g], week.from, week.to);
                return (
                  <div key={g._id} className="grid items-center gap-2 sm:grid-cols-[230px_1fr_72px]">
                    <span className="truncate text-sm font-bold text-lime-50/90">{g.icon} {g.title}</span>
                    <div className="h-3 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gradient-to-r from-lime-600 to-lime-300 transition-all" style={{ width: `${weekMin ? (m / weekMin) * 100 : 0}%` }} />
                    </div>
                    <span className="text-sm font-black text-lime-300 sm:text-right">{fmtHours(m)}</span>
                  </div>
                );
              })}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-lime-300/15 pt-5">
              <span className="font-display text-sm font-black uppercase tracking-widest text-white">💾 {t(lang, "backup")}</span>
              <button onClick={exportBackup} className="ghost-btn rounded-full px-5 py-2.5 text-sm font-black">{t(lang, "download")} JSON</button>
              <label className="ghost-btn cursor-pointer rounded-full px-5 py-2.5 text-sm font-black">
                {t(lang, "restore")} JSON
                <input type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files[0] && importBackup(e.target.files[0])} />
              </label>
            </div>
          </section>

          {active?.ielts && <div className="mt-5"><IeltsPanel goal={active} lang={lang} onChange={updateGoal} /></div>}
        </main>
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm" onClick={() => setIsOpen(false)}>
          <div className="glass-panel w-full max-w-2xl rounded-[2rem] p-6 sm:p-8" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3">
              <h3 className="font-display text-2xl font-black uppercase text-white">{t(lang, "newGoal")}</h3>
              <button onClick={() => setIsOpen(false)} aria-label="Close" className="ml-auto grid h-10 w-10 place-items-center rounded-full border border-lime-300/30 bg-white/5 text-lg font-black text-lime-100 transition hover:bg-lime-400/15">×</button>
            </div>
            <p className="font-display mt-5 text-sm font-black uppercase tracking-widest text-lime-300">{t(lang, "template")}</p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {TEMPLATES.map((tpl) => (
                <button key={tpl.key} onClick={() => setDraft({ ...draft, template: tpl.key })}
                  className={`rounded-3xl border p-4 text-left transition ${draft.template === tpl.key ? "border-lime-400 bg-lime-400/10 shadow-glow" : "border-white/10 bg-black/25 hover:border-lime-300/40"}`}>
                  <span className="text-2xl">{tpl.icon}</span>
                  <span className="font-display ml-2 font-black uppercase text-white">{lang === "bn" ? tpl.titleBn : tpl.titleEn}</span>
                  <p className="mt-1 text-xs leading-relaxed text-lime-50/70">{lang === "bn" ? tpl.descBn : tpl.descEn}</p>
                </button>
              ))}
            </div>
            <div className="mt-5 w-full">
              <label htmlFor="goal-title" className="field-label">{t(lang, "title")}</label>
              <input
                id="goal-title"
                type="text"
                placeholder={lang === "bn" ? "খালি রাখলে Template-এর নাম হবে" : "Leave empty to use template name"}
                value={draft.title}
                onChange={(ev) => setDraft({ ...draft, title: ev.target.value })}
                className="field w-full"
              />
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="w-full">
                <label htmlFor="goal-start" className="field-label">{t(lang, "startDate")}</label>
                <input id="goal-start" type="date" value={draft.startDate} onChange={(ev) => setDraft({ ...draft, startDate: ev.target.value })} className="field w-full" />
              </div>
              <div className="w-full">
                <label htmlFor="goal-end" className="field-label">{t(lang, "endDate")}</label>
                <input id="goal-end" type="date" value={draft.endDate} onChange={(ev) => setDraft({ ...draft, endDate: ev.target.value })} className="field w-full" />
              </div>
            </div>
            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <button onClick={() => setIsOpen(false)} className="ghost-btn rounded-full px-6 py-3 font-display text-sm font-black uppercase">{t(lang, "cancel")}</button>
              <button onClick={() => createGoal(() => setIsOpen(false))} className="lime-btn rounded-full px-7 py-3 font-display text-sm font-black uppercase">{t(lang, "create")} →</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
