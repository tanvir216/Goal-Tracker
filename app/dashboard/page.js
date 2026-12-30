"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import TopBar from "@/components/TopBar";
import Logo from "@/components/Logo";
import dynamic from "next/dynamic";
const IeltsPanel = dynamic(() => import("@/components/IeltsPanel"), { ssr: false });
import TaskEditor from "@/components/TaskEditor";
import FocusTimer from "@/components/FocusTimer";
import MountainCard from "@/components/MountainCard";
import StudentSummary from "@/components/StudentSummary";
import { validateBlocks } from "@/lib/blocks";
import { useLang } from "@/components/Providers";
import { t } from "@/lib/i18n";
import { TEMPLATES, emptyIelts, seedTopics, uid } from "@/lib/templates";
import { dateStr, addDays, minutesBetween, weekRange, streak, fmtHours, goalProgress, daysLeft, badges, bnDigits, fmtDate, fmtMonth, fmtMinutes, autoPlanMilestones, isRestDay } from "@/lib/stats";
import { mergeGoal } from "@/lib/merge";
import { fetchMe, peekMe } from "@/lib/session";

const MOODS = ["😀", "🙂", "😐", "😔", "😫"];
const ICON_CHOICES = ["🎓", "🏫", "💻", "🗣️", "🏃", "💼", "🎯", "📚", "🎨", "💰"];
const COLOR_CHOICES = ["#DDF491", "#2563eb", "#db2777", "#0B362A", "#0B362A", "#0f766e", "#7c3aed"];
const queueKey = (email) => `goal-tracker-queue-${email}`;
const cacheKey = (email) => `goal-tracker-cache-${email}`;

// Old or damaged saved data must never crash the dashboard: keep only
// goal-shaped objects and force the list fields to arrays.
function sanitizeGoals(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((g) => g && typeof g === "object" && g._id)
    .map((g) => ({
      ...g,
      title: typeof g.title === "string" ? g.title : "Goal",
      icon: typeof g.icon === "string" && g.icon ? g.icon : "🎯",
      blocks: Array.isArray(g.blocks) ? g.blocks.filter((b) => b && b.id) : [],
      days: Array.isArray(g.days) ? g.days.filter((d) => d && typeof d.date === "string") : [],
      milestones: Array.isArray(g.milestones) ? g.milestones.filter((m) => m && m.id) : [],
      topics: Array.isArray(g.topics) ? g.topics.filter((x) => x && x.id) : [],
    }));
}

function readQueue(email) {
  try {
    const parsed = JSON.parse(localStorage.getItem(queueKey(email)) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}
function writeQueue(email, queue) {
  try { localStorage.setItem(queueKey(email), JSON.stringify(queue)); } catch {}
}

function SummitCheck({ checked, onChange, children }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} aria-pressed={checked} className="flex min-w-0 items-center gap-3 text-left">
      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border-2 text-sm font-bold transition ${checked ? "border-volt-500 bg-volt-400 text-ink-900 shadow-glow" : "border-ink-900/10 bg-ink-900/5 text-transparent hover:border-ink-900"}`}>✓</span>
      <span className="min-w-0 text-ink-900">{children}</span>
    </button>
  );
}


function GoalMenu({ goal, lang, onEdit, onArchive, onDelete, light = false }) {
  const [open, setOpen] = useState(false);
  const bn = lang === "bn";
  return (
    <span className="relative block shrink-0">
      <button type="button" aria-haspopup="menu" aria-expanded={open}
        aria-label={bn ? `${goal.title} — আরও কাজ` : `${goal.title} — more actions`}
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
        className={`relative z-10 grid h-10 w-10 place-items-center rounded-full text-lg font-extrabold transition ${light ? "bg-white/90 text-[#0B362A] shadow hover:bg-white" : "bg-[#F4F2E5] text-[#0B362A] hover:bg-[#E9F4C4]"}`}>⋯</button>
      {open && (
        <>
          <span className="fixed inset-0 z-40" onClick={(e) => { e.stopPropagation(); setOpen(false); }} aria-hidden="true" />
          <span role="menu" className="absolute right-0 top-full z-50 mt-2 block w-52 overflow-hidden rounded-2xl border border-[#D9D8D1] bg-white p-1.5 text-left shadow-xl">
            <button type="button" role="menuitem" onClick={(e) => { e.stopPropagation(); setOpen(false); onEdit(goal); }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-[#101412] transition hover:bg-[#F4F2E5]">✏️ {t(lang, "editGoal")}</button>
            <button type="button" role="menuitem" onClick={(e) => { e.stopPropagation(); setOpen(false); onArchive(goal); }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-[#101412] transition hover:bg-[#F4F2E5]">🗄️ {goal.archived ? t(lang, "unarchive") : t(lang, "archive")}</button>
            <button type="button" role="menuitem" onClick={(e) => { e.stopPropagation(); setOpen(false); onDelete(goal); }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-red-700 transition hover:bg-red-50">🗑️ {t(lang, "delete")}</button>
          </span>
        </>
      )}
    </span>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const { lang } = useLang();
  const [user, setUser] = useState(null);
  const [goals, setGoals] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [saveInfo, setSaveInfo] = useState({ kind: "", goalId: null, time: "" });
  const [copied, setCopied] = useState(false);
  const [today, setToday] = useState(() => dateStr());
  const [selectedDate, setSelectedDate] = useState(() => dateStr());
  const [calMonth, setCalMonth] = useState(() => dateStr().slice(0, 7));
  const [minuteDrafts, setMinuteDrafts] = useState({});
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState({ template: "ielts", title: "", startDate: dateStr(), endDate: "" });
  const [draftBlocks, setDraftBlocks] = useState(() => TEMPLATES[0].blocks());
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);
  const [editingTasks, setEditingTasks] = useState(false);
  const [taskDraft, setTaskDraft] = useState([]);
  const [taskError, setTaskError] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [editGoalId, setEditGoalId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [newMilestone, setNewMilestone] = useState({ title: "", date: "" });
  const [editingMilestoneId, setEditingMilestoneId] = useState(null);
  const [milestoneDraft, setMilestoneDraft] = useState({ title: "", date: "" });
  const [newTopic, setNewTopic] = useState("");
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerPlanned, setTimerPlanned] = useState(25);
  const [timerTaskId, setTimerTaskId] = useState("");
  const [customMinutes, setCustomMinutes] = useState("");
  const [timerDoneMsg, setTimerDoneMsg] = useState("");
  const [tab, setTab] = useState("today");
  const [openSections, setOpenSections] = useState({});
  const [goalMenuOpen, setGoalMenuOpen] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [goalQuery, setGoalQuery] = useState("");
  const toggleSection = (key) => setOpenSections((v) => ({ ...v, [key]: !v[key] }));

  const goalsRef = useRef([]);
  const userRef = useRef(null);
  const langRef = useRef(lang);
  const todayRef = useRef(today);
  const selectedDateRef = useRef(selectedDate);
  const activeIdRef = useRef(activeId);
  const saveTimers = useRef({});
  const retryTimers = useRef({});
  const latestRef = useRef({});
  const dirtyRef = useRef({});
  const baseRef = useRef({});
  const inFlightRef = useRef(new Set());
  const rerunRef = useRef(new Set());
  const unsavedRef = useRef(new Set());
  const endsAtRef = useRef(0);
  const remainingMsRef = useRef(25 * 60 * 1000);
  const plannedRef = useRef(25);
  const timerBaseRef = useRef(25); // preset the stop/reset button returns to
  const timerTaskRef = useRef("");
  const timerTargetRef = useRef(null); // goal/task/date captured when timer starts
  const timerRunningRef = useRef(false);
  const finishTimerRef = useRef(() => {});

  langRef.current = lang;
  todayRef.current = today;
  selectedDateRef.current = selectedDate;
  activeIdRef.current = activeId;
  timerTaskRef.current = timerTaskId;
  timerRunningRef.current = timerRunning;

  const restDays = user?.preferences?.restDays || [];
  const liveGoals = goals.filter((g) => !g.archived);
  const archivedGoals = goals.filter((g) => g.archived);
  const active = goals.find((g) => g._id === activeId) || liveGoals[0] || goals[0] || null;

  function syncPending() {
    if (userRef.current) setPendingCount(readQueue(userRef.current.email).length);
  }
  function enqueue(snapshot) {
    if (!userRef.current || !snapshot?._id) return;
    const queue = readQueue(userRef.current.email).filter((g) => g._id !== snapshot._id);
    queue.push(snapshot);
    writeQueue(userRef.current.email, queue);
    syncPending();
  }
  function dequeue(id) {
    if (!userRef.current) return;
    writeQueue(userRef.current.email, readQueue(userRef.current.email).filter((g) => g._id !== id));
    syncPending();
  }
  function applyLocalGoal(goal) {
    const exists = goalsRef.current.some((g) => g._id === goal._id);
    const next = exists ? goalsRef.current.map((g) => (g._id === goal._id ? goal : g)) : [...goalsRef.current, goal];
    goalsRef.current = next;
    setGoals(next);
  }
  function applyUpdatedAt(id, updatedAt) {
    if (!updatedAt) return;
    const next = goalsRef.current.map((g) => (g._id === id ? { ...g, updatedAt } : g));
    goalsRef.current = next;
    setGoals(next);
  }

  async function putSnapshot(snapshot) {
    let current = snapshot;
    let merged = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const body = { ...current, _baseUpdatedAt: baseRef.current[current._id] ?? current.updatedAt };
      const r = await fetch(`/api/goals/${current._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await r.json().catch(() => ({}));
      if (r.ok) return { ok: true, goal: data.goal || current, merged };
      if (r.status === 409 && data.goal) {
        baseRef.current[current._id] = data.goal.updatedAt;
        merged = mergeGoal(current, data.goal);
        current = merged;
        continue;
      }
      return { ok: false, status: r.status, error: data.error, merged };
    }
    return { ok: false, status: 409, error: "conflict", merged };
  }

  async function flushSave(id, attempt = 0) {
    if (inFlightRef.current.has(id)) { rerunRef.current.add(id); return; }
    const snapshot = latestRef.current[id];
    if (!snapshot) return;
    const version = dirtyRef.current[id] || 0;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      enqueue(snapshot);
      setSaveInfo({ kind: "pending", goalId: id, time: "" });
      return;
    }
    inFlightRef.current.add(id);
    setSaveInfo({ kind: "saving", goalId: id, time: "" });
    let result;
    try {
      result = await putSnapshot(snapshot);
    } catch {
      inFlightRef.current.delete(id);
      enqueue(latestRef.current[id] || snapshot);
      setSaveInfo({ kind: "pending", goalId: id, time: "" });
      return;
    }
    inFlightRef.current.delete(id);
    if (result.ok) {
      baseRef.current[id] = result.goal.updatedAt;
      dequeue(id);
      const changed = (dirtyRef.current[id] || 0) !== version;
      if (result.merged) {
        if (changed) {
          const current = goalsRef.current.find((g) => g._id === id);
          const remerged = current ? mergeGoal(current, result.merged) : result.merged;
          applyLocalGoal(remerged);
          latestRef.current[id] = remerged;
        } else {
          applyLocalGoal({ ...result.merged, updatedAt: result.goal.updatedAt });
        }
      } else {
        applyUpdatedAt(id, result.goal.updatedAt);
      }
      if (changed || rerunRef.current.has(id)) {
        rerunRef.current.delete(id);
        setSaveInfo({ kind: "saving", goalId: id, time: "" });
        clearTimeout(saveTimers.current[id]);
        saveTimers.current[id] = setTimeout(() => flushSave(id, 0), 300);
      } else {
        unsavedRef.current.delete(id);
        setSaveInfo({ kind: "saved", goalId: id, time: new Date().toLocaleTimeString(langRef.current === "bn" ? "bn-BD" : "en-GB") });
      }
      return;
    }
    if (result.status === 404) {
      dequeue(id);
      unsavedRef.current.delete(id);
      setSaveInfo({ kind: "failed", goalId: id, time: "" });
      return;
    }
    if (attempt < 3) {
      setSaveInfo({ kind: "saving", goalId: id, time: "" });
      clearTimeout(retryTimers.current[id]);
      retryTimers.current[id] = setTimeout(() => flushSave(id, attempt + 1), [2000, 5000, 15000][attempt]);
    } else {
      enqueue(latestRef.current[id] || snapshot);
      setSaveInfo({ kind: "failed", goalId: id, time: "" });
    }
  }

  async function flushQueue() {
    if (!userRef.current || (typeof navigator !== "undefined" && !navigator.onLine)) return;
    const queue = readQueue(userRef.current.email);
    for (const snapshot of queue) {
      if (!snapshot?._id || inFlightRef.current.has(snapshot._id)) continue;
      inFlightRef.current.add(snapshot._id);
      let result;
      try {
        result = await putSnapshot(snapshot);
      } catch {
        inFlightRef.current.delete(snapshot._id);
        setSaveInfo({ kind: "pending", goalId: snapshot._id, time: "" });
        break;
      }
      inFlightRef.current.delete(snapshot._id);
      if (result.ok) {
        baseRef.current[snapshot._id] = result.goal.updatedAt;
        dequeue(snapshot._id);
        if (unsavedRef.current.has(snapshot._id)) {
          applyUpdatedAt(snapshot._id, result.goal.updatedAt);
        } else if (goalsRef.current.some((g) => g._id === snapshot._id)) {
          applyLocalGoal({ ...(result.merged || snapshot), updatedAt: result.goal.updatedAt });
        }
        setSaveInfo({ kind: "saved", goalId: snapshot._id, time: new Date().toLocaleTimeString(langRef.current === "bn" ? "bn-BD" : "en-GB") });
      } else if (result.status === 404) {
        dequeue(snapshot._id);
      } else {
        setSaveInfo({ kind: "failed", goalId: snapshot._id, time: "" });
        break;
      }
    }
    syncPending();
  }

  function persist(goal) {
    latestRef.current[goal._id] = goal;
    dirtyRef.current[goal._id] = (dirtyRef.current[goal._id] || 0) + 1;
    unsavedRef.current.add(goal._id);
    setSaveInfo({ kind: typeof navigator !== "undefined" && !navigator.onLine ? "pending" : "saving", goalId: goal._id, time: "" });
    clearTimeout(saveTimers.current[goal._id]);
    saveTimers.current[goal._id] = setTimeout(() => flushSave(goal._id, 0), 600);
  }

  function updateGoal(next) {
    applyLocalGoal(next);
    persist(next);
  }

  function retryFailed() {
    flushQueue();
    for (const id of [...unsavedRef.current]) flushSave(id, 0);
  }

  async function loadGoals(meUser, prefetched) {
    try {
      const request = prefetched || fetch("/api/goals", { cache: "no-store" }).catch(() => null);
      const r = await Promise.race([
        request,
        new Promise((resolve) => setTimeout(() => resolve(null), 12000)),
      ]);
      if (!r) throw new Error("load failed");
      if (!r.ok) throw new Error("load failed");
      const data = await r.json().catch(() => ({}));
      const serverGoals = sanitizeGoals(data.goals);
      for (const g of serverGoals) baseRef.current[g._id] = g.updatedAt;
      const queuedRaw = readQueue(meUser.email).filter((q) => serverGoals.some((g) => g._id === q._id));
      // Merge offline queue with the server copy so newer work from another
      // device is never overwritten by an old queued snapshot.
      const merged = serverGoals.map((g) => {
        const q = queuedRaw.find((x) => x._id === g._id);
        return q ? { ...mergeGoal(q, g), updatedAt: g.updatedAt } : g;
      });
      const queued = merged.filter((g) => queuedRaw.some((q) => q._id === g._id));
      writeQueue(meUser.email, queued);
      goalsRef.current = merged;
      setGoals(merged);
      setActiveId((prev) => (merged.some((g) => g._id === prev) ? prev : (merged.find((g) => !g.archived) || merged[0])?._id || null));
      setLoadError(false);
      syncPending();
      if (queued.length) setTimeout(() => flushQueue(), 0);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    (async () => {
      // Cached data আগে দেখাও, network পেছনে।
      const known = peekMe();
      if (known) {
        userRef.current = known;
        setUser(known);
        try {
          const cached = sanitizeGoals(JSON.parse(localStorage.getItem(cacheKey(known.email)) || "[]"));
          if (cached.length) {
            goalsRef.current = cached;
            setGoals(cached);
            setActiveId((cached.find((g) => !g.archived) || cached[0])?._id || null);
            for (const g of cached) baseRef.current[g._id] = g.updatedAt;
            setLoading(false);
          }
        } catch {}
      }
      setIsOffline(typeof navigator !== "undefined" && !navigator.onLine);
      // me আর goals একসাথে, একটার পর একটা নয়।
      const goalsPromise = fetch("/api/goals", { cache: "no-store" }).catch(() => null);
      const meUser = await fetchMe();
      if (!meUser) { router.push("/login"); return; }
      userRef.current = meUser;
      setUser(meUser);
      syncPending();
      await loadGoals(meUser, goalsPromise);
    })();
  }, [router]);

  useEffect(() => {
    if (user && goals.length) {
      try { localStorage.setItem(cacheKey(user.email), JSON.stringify(goals)); } catch {}
    }
  }, [goals, user]);

  useEffect(() => {
    const onOnline = () => { setIsOffline(false); flushQueue(); for (const id of [...unsavedRef.current]) flushSave(id, 0); };
    const onOffline = () => setIsOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => { window.removeEventListener("online", onOnline); window.removeEventListener("offline", onOffline); };
  }, []);

  useEffect(() => {
    const checkDay = () => {
      const now = dateStr();
      if (now !== todayRef.current) {
        if (selectedDateRef.current === todayRef.current) setSelectedDate(now);
        setToday(now);
      }
      if (timerRunningRef.current && endsAtRef.current) {
        const remaining = endsAtRef.current - Date.now();
        if (remaining <= 0) finishTimerRef.current();
        else setTimerSeconds(Math.ceil(remaining / 1000));
      }
    };
    const id = setInterval(checkDay, 30000);
    window.addEventListener("focus", checkDay);
    document.addEventListener("visibilitychange", checkDay);
    return () => { clearInterval(id); window.removeEventListener("focus", checkDay); document.removeEventListener("visibilitychange", checkDay); };
  }, []);

  useEffect(() => { setMinuteDrafts({}); }, [activeId, selectedDate]);

  useEffect(() => {
    if (!active) return;
    if (!(active.blocks || []).some((b) => b.id === timerTaskId)) setTimerTaskId(active.blocks?.[0]?.id || "");
  }, [active?._id, active?.blocks, timerTaskId]);

  function entryFor(goal, date) {
    const found = (Array.isArray(goal.days) ? goal.days : []).find((d) => d && d.date === date);
    if (found) {
      return {
        date, note: "", mood: "", diary: "", ...found,
        done: Array.isArray(found.done) ? found.done : [],
        doneAt: found.doneAt && typeof found.doneAt === "object" ? found.doneAt : {},
        minutes: found.minutes && typeof found.minutes === "object" ? found.minutes : {},
        totalMinutes: Number(found.totalMinutes) || 0,
      };
    }
    let note = "";
    try { note = localStorage.getItem(`goal-note-${goal._id}-${date}`) || ""; } catch {}
    return { date, done: [], minutes: {}, totalMinutes: 0, note, mood: "", diary: "" };
  }
  function setEntryFor(goal, date, entry) {
    const days = [...(goal.days || []).filter((d) => d.date !== date), entry].sort((a, b) => a.date.localeCompare(b.date));
    try { localStorage.setItem(`goal-note-${goal._id}-${date}`, entry.note || ""); } catch {}
    updateGoal({ ...goal, days });
  }
  function withTotal(entry) {
    return { ...entry, totalMinutes: (entry.done || []).reduce((s, id) => s + (Number(entry.minutes?.[id]) || 0), 0) };
  }
  function toggleBlock(goal, block, checked) {
    const entry = entryFor(goal, selectedDate);
    const draftValue = minuteDrafts[block.id];
    const minutesValue = draftValue !== undefined && draftValue !== "" ? Number(draftValue) || 0 : (entry.minutes[block.id] || block.minutes);
    const done = checked ? [...new Set([...entry.done, block.id])] : entry.done.filter((x) => x !== block.id);
    const now = Date.now();
    const doneAt = { ...(entry.doneAt || {}) };
    let unticked = Array.isArray(goal.unticked) ? goal.unticked : [];
    if (checked) {
      doneAt[block.id] = now;
      unticked = unticked.filter((u) => !(u.date === selectedDate && u.id === block.id));
    } else {
      unticked = [...unticked.filter((u) => !(u.date === selectedDate && u.id === block.id)),
        { date: selectedDate, id: block.id, at: now }];
    }
    const days = [...(goal.days || []).filter((d) => d.date !== selectedDate),
      withTotal({ ...entry, done, doneAt, minutes: { ...entry.minutes, [block.id]: minutesValue } })]
      .sort((a, b) => a.date.localeCompare(b.date));
    updateGoal({ ...goal, days, unticked });
  }
  function setBlockMinutes(goal, block, value, entry) {
    setMinuteDrafts((prev) => ({ ...prev, [block.id]: value }));
    if (entry.done.includes(block.id)) {
      setEntryFor(goal, selectedDate, withTotal({ ...entry, minutes: { ...entry.minutes, [block.id]: Number(value) || 0 } }));
    }
  }

  function beep() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      [0, 0.35, 0.7].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = 880;
        gain.gain.value = 0.15;
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(ctx.currentTime + offset);
        osc.stop(ctx.currentTime + offset + 0.25);
      });
    } catch {}
  }

  function finishTimer() {
    setTimerRunning(false);
    timerRunningRef.current = false;
    setTimerSeconds(0);
    remainingMsRef.current = 0;
    beep();
    const target = timerTargetRef.current;
    timerTargetRef.current = null;
    const goal = goalsRef.current.find((g) => g._id === (target?.goalId || activeIdRef.current))
      || goalsRef.current.find((g) => !g.archived);
    const block = goal?.blocks?.find((b) => b.id === (target?.taskId || timerTaskRef.current));
    if (goal && block) {
      const date = target?.date || selectedDateRef.current;
      const entry = entryFor(goal, date);
      const existing = entry.done.includes(block.id) ? Number(entry.minutes[block.id]) || 0 : 0;
      const done = [...new Set([...entry.done, block.id])];
      setEntryFor(goal, date, withTotal({ ...entry, done, minutes: { ...entry.minutes, [block.id]: existing + plannedRef.current } }));
    }
    setTimerDoneMsg(t(langRef.current, "timerDone"));
  }
  finishTimerRef.current = finishTimer;

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      const remaining = endsAtRef.current - Date.now();
      if (remaining <= 0) finishTimerRef.current();
      else setTimerSeconds(Math.ceil(remaining / 1000));
    }, 250);
    return () => clearInterval(id);
  }, [timerRunning]);

  function setTimerPreset(minutes) {
    const m = Math.max(1, Math.min(600, Math.round(Number(minutes) || 25)));
    plannedRef.current = m;
    timerBaseRef.current = m;
    setTimerPlanned(m);
    remainingMsRef.current = m * 60 * 1000;
    setTimerSeconds(m * 60);
    timerTargetRef.current = null;
    setTimerRunning(false);
    setTimerDoneMsg("");
  }
  function toggleTimer() {
    if (timerRunning) {
      remainingMsRef.current = Math.max(0, endsAtRef.current - Date.now());
      setTimerRunning(false);
      return;
    }
    if (remainingMsRef.current <= 0) remainingMsRef.current = plannedRef.current * 60 * 1000;
    if (!timerTargetRef.current) {
      timerTargetRef.current = {
        goalId: activeIdRef.current,
        taskId: timerTaskRef.current,
        date: selectedDateRef.current,
      };
    }
    endsAtRef.current = Date.now() + remainingMsRef.current;
    setTimerDoneMsg("");
    setTimerRunning(true);
  }

  function adjustTimer(deltaMinutes) {
    const currentMs = timerRunningRef.current && endsAtRef.current
      ? Math.max(0, endsAtRef.current - Date.now())
      : remainingMsRef.current;
    const nextMs = Math.max(60 * 1000, Math.min(600 * 60 * 1000, currentMs + deltaMinutes * 60 * 1000));
    remainingMsRef.current = nextMs;
    if (timerRunningRef.current) endsAtRef.current = Date.now() + nextMs;
    plannedRef.current = Math.max(1, Math.round(nextMs / 60000));
    setTimerPlanned(plannedRef.current);
    setTimerSeconds(Math.ceil(nextMs / 1000));
    setTimerDoneMsg("");
  }

  function stopTimer() {
    timerTargetRef.current = null;
    setTimerRunning(false);
    timerRunningRef.current = false;
    endsAtRef.current = 0;
    plannedRef.current = timerBaseRef.current;
    setTimerPlanned(timerBaseRef.current);
    remainingMsRef.current = timerBaseRef.current * 60 * 1000;
    setTimerSeconds(timerBaseRef.current * 60);
    setTimerDoneMsg("");
  }

  useEffect(() => {
    const onSearch = (ev) => { setGoalQuery(String(ev.detail || "")); setTab("goals"); };
    const onTab = (ev) => { if (["today", "goals", "report", "more"].includes(ev.detail)) setTab(ev.detail); };
    try {
      const saved = sessionStorage.getItem("goal-tracker-tab");
      if (["today", "goals", "report", "more"].includes(saved)) setTab(saved);
    } catch {}
    const onCreate = () => { try { sessionStorage.removeItem("goal-tracker-create"); } catch {} openCreate(); };
    try {
      if (sessionStorage.getItem("goal-tracker-create") === "1") {
        sessionStorage.removeItem("goal-tracker-create");
        setTimeout(() => openCreate(), 0);
      }
    } catch {}
    window.addEventListener("goal-tracker-create", onCreate);
    window.addEventListener("goal-tracker-search", onSearch);
    window.addEventListener("goal-tracker-tab", onTab);
    return () => {
      window.removeEventListener("goal-tracker-create", onCreate);
      window.removeEventListener("goal-tracker-search", onSearch);
      window.removeEventListener("goal-tracker-tab", onTab);
    };
  }, []);

  useEffect(() => {
    if (!focusOpen) return;
    const onKey = (ev) => { if (ev.key === "Escape") setFocusOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focusOpen]);

  function endTimer() {
    stopTimer();
    setFocusOpen(false);
  }

  function openCreate(templateKey) {
    const key = templateKey || draft.template;
    const tpl = TEMPLATES.find((x) => x.key === key) || TEMPLATES[6];
    setDraft((d) => ({ ...d, template: tpl.key }));
    setDraftBlocks(tpl.blocks());
    setCreateError("");
    setIsOpen(true);
  }

  async function createGoal() {
    const tpl = TEMPLATES.find((x) => x.key === draft.template) || TEMPLATES[6];
    const checked = validateBlocks(draftBlocks, lang);
    if (!checked.ok) { setCreateError(checked.error); return; }
    const body = {
      title: draft.title.trim() || (lang === "bn" ? tpl.titleBn : tpl.titleEn),
      category: tpl.key, icon: tpl.icon, color: tpl.color,
      description: lang === "bn" ? tpl.descBn : tpl.descEn,
      startDate: draft.startDate, endDate: draft.endDate,
      dailyTargetMinutes: checked.totalMinutes,
      blocks: checked.blocks,
      milestones: draft.endDate ? autoPlanMilestones(tpl.key, draft.startDate || today, draft.endDate, lang) : tpl.milestones(),
      topics: seedTopics(tpl.key),
      archived: false,
      ielts: tpl.key === "ielts" ? emptyIelts() : null,
    };
    setCreating(true);
    setCreateError("");
    try {
      const r = await fetch("/api/goals", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.goal) { setCreateError(data.error || t(lang, "goalCreateFailed")); return; }
      baseRef.current[data.goal._id] = data.goal.updatedAt;
      applyLocalGoal(data.goal);
      setActiveId(data.goal._id);
      setIsOpen(false);
      setTab("today");
    } catch {
      setCreateError(t(lang, "networkError"));
    } finally {
      setCreating(false);
    }
  }

  function startEditTasks(goal) {
    setTaskDraft((goal.blocks || []).map((b) => ({ ...b })));
    setTaskError("");
    setEditingTasks(true);
  }
  function saveTasks(goal) {
    const checked = validateBlocks(taskDraft, lang);
    if (!checked.ok) { setTaskError(checked.error); return; }
    const keptIds = new Set(checked.blocks.map((b) => b.id));
    const removedNow = (goal.blocks || []).filter((b) => !keptIds.has(b.id))
      .map((b) => ({ id: b.id, at: Date.now() }));
    const removedBlocks = [...(Array.isArray(goal.removedBlocks) ? goal.removedBlocks : []), ...removedNow]
      .filter((r) => !keptIds.has(r.id));
    updateGoal({ ...goal, blocks: checked.blocks, dailyTargetMinutes: checked.totalMinutes, removedBlocks });
    setTaskError("");
    setEditingTasks(false);
  }

  function archiveGoal(goal) {
    if (!goal.archived && !window.confirm(lang === "bn" ? "এই Goal-টা Archive করবেন? পরে ফেরত আনা যাবে।" : "Archive this goal? You can bring it back later.")) return;
    updateGoal({ ...goal, archived: !goal.archived });
  }
  function openEditGoal(goal) {
    setActiveId(goal._id);
    setEditGoalId(goal._id);
    setEditDraft({
      title: goal.title || "", description: goal.description || "", icon: goal.icon || "🎯",
      color: goal.color || "#DDF491", startDate: goal.startDate || "", endDate: goal.endDate || "",
      milestones: null,
    });
    setEditOpen(true);
  }
  function saveEditGoal() {
    const target = goalsRef.current.find((g) => g._id === editGoalId) || active;
    if (!target || !editDraft) return;
    updateGoal({
      ...target,
      title: editDraft.title.trim() || target.title,
      description: editDraft.description,
      icon: editDraft.icon,
      color: editDraft.color,
      startDate: editDraft.startDate,
      endDate: editDraft.endDate,
      milestones: editDraft.milestones || target.milestones,
    });
    setEditOpen(false);
  }

  async function deleteGoal(goal) {
    if (!confirm(lang === "bn" ? "এই Goal মুছে ফেলবেন?" : "Delete this goal?")) return;
    try {
      const r = await fetch(`/api/goals/${goal._id}`, { method: "DELETE" });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { alert(data.error || t(lang, "deleteFailed")); return; }
    } catch {
      alert(t(lang, "networkError"));
      return;
    }
    clearTimeout(saveTimers.current[goal._id]);
    clearTimeout(retryTimers.current[goal._id]);
    delete latestRef.current[goal._id];
    unsavedRef.current.delete(goal._id);
    dequeue(goal._id);
    const next = goalsRef.current.filter((g) => g._id !== goal._id);
    goalsRef.current = next;
    setGoals(next);
    if (userRef.current) {
      try { localStorage.setItem(cacheKey(userRef.current.email), JSON.stringify(next)); } catch {}
    }
    setActiveId((next.find((g) => !g.archived) || next[0])?._id || null);
    setEditingTasks(false);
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
    const data = await r.json().catch(() => ({}));
    if (r.ok) {
      goalsRef.current = data.goals || [];
      setGoals(data.goals || []);
      for (const g of data.goals || []) baseRef.current[g._id] = g.updatedAt;
      alert(`Restore: ${data.created} new, ${data.merged} merged, ${data.skipped} skipped. Old data was not deleted.`);
    } else alert(data.error || "Restore failed.");
  }

  const week = weekRange(0), prevWeek = weekRange(-1);
  const weekMin = minutesBetween(liveGoals, week.from, week.to);
  const prevMin = minutesBetween(liveGoals, prevWeek.from, prevWeek.to);
  const monthMin = minutesBetween(liveGoals, today.slice(0, 8) + "01", today);
  const todayMin = minutesBetween(liveGoals, today, today);
  const bestDay = useMemo(() => {
    let best = { date: "-", min: 0 };
    for (let i = 0; i < 7; i++) {
      const d = addDays(week.from, i); const m = minutesBetween(liveGoals, d, d);
      if (m > best.min) best = { date: d, min: m };
    }
    return best;
  }, [goals, week.from]);

  function copySummary() {
    const lines = liveGoals.map((g) => `${g.icon} ${g.title}: ${fmtHours(minutesBetween([g], week.from, week.to), lang)}`).join("\n");
    const text = `📊 ${t(lang, "report")} (${fmtDate(week.from, lang)} → ${fmtDate(week.to, lang)})\n${t(lang, "totalHours")}: ${fmtHours(weekMin, lang)} (${t(lang, "lastWeek")}: ${fmtHours(prevMin, lang)})\n🔥 ${bnDigits(streak(goals, restDays), lang)} ${t(lang, "streak")}\n${lines}`;
    navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000);
  }

  if (loading && !goals.length && !user) {
    return (
      <div className="summit-bg grid min-h-screen place-items-center">
        <div className="text-center">
          <Logo size={72} className="mx-auto" />
          <p className="font-display mt-3 text-lg font-bold tracking-widest text-ember-500">{t(lang, "loading")}</p>
        </div>
      </div>
    );
  }

  const entry = active ? entryFor(active, selectedDate) : null;
  const calFirst = `${calMonth}-01`;
  const calLead = new Date(calFirst + "T12:00:00").getDay();
  const calStart = addDays(calFirst, -calLead);
  const calDays = Array.from({ length: 42 }, (_, i) => addDays(calStart, i));
  const shiftMonth = (n) => {
    const [y, mo] = calMonth.split("-").map(Number);
    const d = new Date(y, mo - 1 + n, 1);
    setCalMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  };
  const selectedPct = active ? Math.min(100, ((entry?.totalMinutes || 0) / Math.max(1, active.dailyTargetMinutes || 1)) * 100) : 0;
  const countdown = active ? daysLeft(active) : null;
  const topics = active?.topics || [];
  const topicsDone = topics.filter((x) => x.done).length;
  const topicsPct = topics.length ? Math.round((topicsDone / topics.length) * 100) : 0;
  const recentDiary = active
    ? [...(active.days || [])].filter((d) => d.mood || d.diary).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7)
    : [];
  const saveText = isOffline
    ? `📴 ${t(lang, "offline")}${pendingCount ? ` · ${t(lang, "pendingSync")}: ${bnDigits(pendingCount, lang)}` : ""}`
    : saveInfo.kind === "saving" ? t(lang, "saving")
    : saveInfo.kind === "pending" ? `⏳ ${t(lang, "pendingSync")}${pendingCount ? `: ${bnDigits(pendingCount, lang)}` : ""}`
    : saveInfo.kind === "failed" ? `⚠️ ${t(lang, "saveFailed")}`
    : saveInfo.kind === "saved" ? `${t(lang, "savedAt")} · ${bnDigits(saveInfo.time, lang)}`
    : (lang === "bn" ? "Data Browser + Server দুই জায়গাতেই Save থাকে" : "Data is saved in your browser and on the server");

  const bn = lang === "bn";
  const timerMm = String(Math.floor(timerSeconds / 60)).padStart(2, "0");
  const timerSs = String(timerSeconds % 60).padStart(2, "0");
  const ringPct = Math.max(0, Math.min(1, timerSeconds / Math.max(1, timerPlanned * 60)));
  const shownGoals = goalQuery ? liveGoals.filter((g) => g.title.toLowerCase().includes(goalQuery.toLowerCase())) : liveGoals;
  const weeklyTarget = Math.max(1, liveGoals.reduce((a, g) => a + (g.dailyTargetMinutes || 0), 0) * 7);
  const weeklyPct = Math.min(100, Math.round((weekMin / weeklyTarget) * 100));
  const completedMilestones = liveGoals.reduce((a, g) => a + (g.milestones || []).filter((m) => m.done).length, 0);
  const upcomingMilestones = liveGoals.flatMap((g) => (g.milestones || []).filter((m) => !m.done).map((m) => ({ ...m, goalTitle: g.title, goalId: g._id })))
    .sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999")).slice(0, 4);
  const weekBars = Array.from({ length: 7 }, (_, i) => { const d = addDays(week.from, i); return { date: d, min: minutesBetween(liveGoals, d, d) }; });
  const weekBarMax = Math.max(1, ...weekBars.map((x) => x.min));

  return (
    <div className="summit-bg relative min-h-screen overflow-x-clip">
      <div className="relative">
        <TopBar user={user} />
        <main className="mx-auto w-full max-w-7xl px-4 pb-24 pt-4 sm:px-6 lg:pb-8">


          {loadError && (
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-[1.8rem] border border-red-300 bg-red-500/10 px-5 py-4">
              <p className="min-w-0 flex-1 text-sm font-bold text-red-700">⚠️ {t(lang, "loadFailed")} — {t(lang, "loadFailedHint")}</p>
              <button onClick={() => user && loadGoals(user)} className="grad-btn shrink-0 rounded-full px-5 py-2.5 font-display text-sm font-bold">{t(lang, "retry")}</button>
            </div>
          )}
          {(isOffline || pendingCount > 0) && (
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-[1.8rem] border border-ember-500/50 bg-ember-500/10 px-5 py-4">
              <p className="min-w-0 flex-1 text-sm font-bold text-ink-900">
                {isOffline ? `📴 ${t(lang, "offline")}` : `⏳ ${t(lang, "pendingSync")}`}
                {pendingCount > 0 ? ` · ${t(lang, "pendingSync")}: ${bnDigits(pendingCount, lang)}` : ""}
              </p>
              {!isOffline && pendingCount > 0 && (
                <button onClick={retryFailed} className="grad-btn shrink-0 rounded-full px-5 py-2.5 font-display text-sm font-bold">{t(lang, "retry")}</button>
              )}
            </div>
          )}
          {saveInfo.kind === "failed" && (
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-[1.8rem] border border-red-300 bg-red-500/10 px-5 py-4">
              <p className="min-w-0 flex-1 text-sm font-bold text-red-700">⚠️ {t(lang, "saveFailed")}</p>
              <button onClick={retryFailed} className="grad-btn shrink-0 rounded-full px-5 py-2.5 font-display text-sm font-bold">{t(lang, "retry")}</button>
            </div>
          )}

          {loading && !goals.length && (
            <section aria-busy="true" aria-label={t(lang, "loading")} className="mt-2">
              <div className="grid animate-pulse gap-5">
                <div className="h-10 w-72 max-w-full rounded-2xl bg-[#E9F4C4]" />
                <div className="h-44 rounded-3xl bg-[#0B362A]/10" />
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="h-24 rounded-2xl bg-white/70" />
                  <div className="h-24 rounded-2xl bg-white/70" />
                  <div className="h-24 rounded-2xl bg-white/70" />
                </div>
                <div className="h-56 rounded-3xl bg-white/70" />
              </div>
              <p className="mt-4 text-center text-sm font-bold text-[#0B362A]">{t(lang, "loading")}</p>
            </section>
          )}

          {!loading && loadError && !goals.length && (
            <section className="panel mt-5 rounded-3xl p-8 text-center">
              <p className="text-4xl" aria-hidden="true">🏔️</p>
              <h2 className="font-display mt-3 text-2xl font-bold text-ink-900">{t(lang, "loadFailed")}</h2>
              <p className="mx-auto mt-1 max-w-md text-sm font-semibold text-ink-900/60">{t(lang, "loadFailedHint")}</p>
              <button onClick={() => user && loadGoals(user)} className="grad-btn mt-5 rounded-full px-7 py-3 font-display text-sm font-bold">{t(lang, "retry")}</button>
            </section>
          )}

          {!loading && !loadError && !liveGoals.length && (tab === "today" || tab === "more") && (
            <section className="panel mt-5 rounded-3xl p-8 text-center">
              <Logo size={72} className="mx-auto" />
              <h2 className="font-display mt-3 text-2xl font-bold text-ink-900">{t(lang, "noGoals")}</h2>
              <p className="mx-auto mt-1 max-w-md text-sm font-semibold text-ink-900/60">
                {archivedGoals.length
                  ? (lang === "bn" ? "সব Goal Archive করা আছে। My Goals থেকে ফেরত আনুন, বা নতুন Goal বানান।" : "All your goals are archived. Bring one back from My Goals, or create a new goal.")
                  : t(lang, "noGoalsHint")}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                <button onClick={() => openCreate()} className="grad-btn rounded-full px-7 py-3 font-display text-sm font-bold">
                  + {t(lang, "newGoal")}
                </button>
                {archivedGoals.length > 0 && (
                  <button onClick={() => setTab("goals")} className="ghost-btn rounded-full px-6 py-3 font-display text-sm font-bold">
                    {t(lang, "goals")}
                  </button>
                )}
              </div>
              <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                {TEMPLATES.map((tpl) => (
                  <button key={tpl.key} onClick={() => openCreate(tpl.key)}
                    className="ghost-btn rounded-full px-5 py-3 font-display text-sm font-bold">
                    {tpl.icon} {lang === "bn" ? tpl.titleBn : tpl.titleEn}
                  </button>
                ))}
              </div>
            </section>
          )}

          {tab === "today" && active && entry && (
          <section aria-label={bn ? "আজকের বোর্ড" : "Today board"} className="mt-2">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#101412] sm:text-3xl">
              {bn ? <>আজকের দিনটা <span className="relative text-[#0B362A]">কাজে লাগান।<svg viewBox="0 0 200 12" className="absolute -bottom-1 left-0 w-full" aria-hidden="true"><path d="M2 9 Q100 2 198 7" fill="none" stroke="#DDF491" strokeWidth="5" strokeLinecap="round"/></svg></span></>
                  : <>Make today <span className="relative text-[#0B362A]">count.<svg viewBox="0 0 200 12" className="absolute -bottom-1 left-0 w-full" aria-hidden="true"><path d="M2 9 Q100 2 198 7" fill="none" stroke="#DDF491" strokeWidth="5" strokeLinecap="round"/></svg></span></>}
            </h1>
            <p className="mt-2 text-sm font-semibold text-[#686D68]">{t(lang,"welcome")}, {user?.name} · {saveText}</p>
            {isRestDay(today, restDays) && <p className="mt-2 inline-block rounded-full bg-[#E9F4C4] px-3 py-1 text-xs font-bold text-[#0B362A]">🌙 {t(lang,"restDayNotice")}</p>}

            <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <div className="order-2 grid min-w-0 content-start gap-4 lg:order-none">
                <div className="relative overflow-hidden rounded-[1.4rem] bg-[#0B362A] p-6 text-white sm:p-7">
                  <svg viewBox="0 0 320 200" className="pointer-events-none absolute -right-6 top-1/2 hidden w-72 -translate-y-1/2 sm:block" aria-hidden="true">
                    <circle cx="190" cy="100" r="46" fill="#DDF491"/>
                    <ellipse cx="190" cy="100" rx="130" ry="42" fill="none" stroke="#DDF491" strokeWidth="2.5" transform="rotate(-18 190 100)"/>
                    <ellipse cx="190" cy="100" rx="105" ry="66" fill="none" stroke="#A8C9BA" strokeWidth="2" transform="rotate(24 190 100)" opacity="0.7"/>
                    <path d="M52 44l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#DDF491"/>
                    <path d="M282 34l2.4 6.4 6.4 2.4-6.4 2.4-2.4 6.4-2.4-6.4-6.4-2.4 6.4-2.4z" fill="#E9F4C4"/>
                  </svg>
                  <div className="relative">
                    <h2 className="font-display text-3xl font-extrabold leading-[1.08] sm:text-3xl">{bn ? "ছোট ছোট ধাপ।" : "Small steps."}<br/><span className="text-[#DDF491]">{bn ? "বড় পরিবর্তন।" : "Big changes."}</span></h2>
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <span className="relative grid h-12 w-12 place-items-center">
                        <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90"><circle cx="24" cy="24" r="20" fill="none" stroke="#174B3B" strokeWidth="5"/><circle cx="24" cy="24" r="20" fill="none" stroke="#DDF491" strokeWidth="5" strokeLinecap="round" strokeDasharray={2*Math.PI*20} strokeDashoffset={2*Math.PI*20*(1-weeklyPct/100)}/></svg>
                        <span className="text-[11px] font-extrabold">{bnDigits(weeklyPct, lang)}%</span>
                      </span>
                      <span className="text-sm font-bold">{bnDigits(weeklyPct, lang)}% <span className="font-semibold text-white/70">{bn ? "সাপ্তাহিক অগ্রগতি" : "Weekly Progress"}</span></span>
                      <span className="hidden h-6 w-px bg-white/25 sm:block" aria-hidden="true" />
                      <button type="button" onClick={() => setTab("goals")} className="flex items-center gap-2 text-sm font-bold">{bn ? "চালিয়ে যান!" : "Keep going!"}<span className="grid h-8 w-8 place-items-center rounded-full bg-[#DDF491] text-[#0B362A]">→</span></button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 sm:gap-4">
                  {[
                    { icon: "🚩", bg: "#E9F4C4", label: bn ? "চলমান Goal" : "Active Goals", value: bnDigits(String(liveGoals.length).padStart(2, "0"), lang) },
                    { icon: "🏆", bg: "#E9F4C4", label: bn ? "সম্পন্ন ধাপ" : "Completed", value: bnDigits(String(completedMilestones).padStart(2, "0"), lang) },
                    { icon: "🔥", bg: "#FDF0D5", label: bn ? "ধারাবাহিকতা" : "Current Streak", value: `${bnDigits(streak(goals, restDays), lang)} ${bn ? "দিন" : "days"}` },
                  ].map((x) => (
                    <div key={x.label} className="flex items-center gap-3 rounded-2xl border border-[#D9D8D1] bg-[#FCF6EF] p-3.5 sm:p-4">
                      <span className="hidden h-12 w-12 shrink-0 place-items-center rounded-2xl text-xl sm:grid" style={{ background: x.bg }} aria-hidden="true">{x.icon}</span>
                      <span className="min-w-0"><span className="block truncate text-xs font-semibold text-[#686D68]">{x.label}</span>
                      <span className="font-display text-xl font-extrabold text-[#101412] sm:text-2xl">{x.value}</span></span>
                    </div>
                  ))}
                </div>

                <div>
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-display text-2xl font-extrabold text-[#101412]">{bn ? "আপনার Goal" : "Your Goals"}</h2>
                    <button type="button" onClick={() => setTab("goals")} className="text-sm font-bold text-[#0B362A]">{bn ? "সব দেখুন" : "View All"} →</button>
                  </div>
                  <div className="mt-3 divide-y divide-[#D9D8D1] rounded-2xl border border-[#D9D8D1] bg-[#FCF6EF]">
                    {shownGoals.slice(0, 5).map((g) => {
                      const pct = goalProgress(g, restDays);
                      return (
                        <div key={g._id} className="flex items-center gap-3 px-4 py-3.5">
                          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#0B362A] text-xl" aria-hidden="true">{g.icon || "🎯"}</span>
                          <button type="button" onClick={() => { setActiveId(g._id); }} className="min-w-0 flex-1 text-left">
                            <span className="block truncate font-display text-[15px] font-bold text-[#101412]">{g.title}</span>
                            <span className="block truncate text-xs font-semibold text-[#686D68]">{g.description || (bn ? "প্রতিদিন এক ধাপ করে এগিয়ে যান।" : "One step every day.")}</span>
                          </button>
                          <span className="hidden w-36 items-center gap-2 sm:flex">
                            <span className="text-sm font-extrabold text-[#101412]">{bnDigits(pct, lang)}%</span>
                            <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#E3E2DB]"><span className="block h-full rounded-full bg-[#0B362A]" style={{ width: `${pct}%` }} /></span>
                          </span>
                          <span className="text-sm font-extrabold text-[#101412] sm:hidden">{bnDigits(pct, lang)}%</span>
                          <GoalMenu goal={g} lang={lang} onEdit={openEditGoal} onArchive={archiveGoal} onDelete={deleteGoal} />
                        </div>
                      );
                    })}
                    {!shownGoals.length && <p className="px-4 py-6 text-sm font-semibold text-[#686D68]">{t(lang,"noGoals")}</p>}
                  </div>
                </div>
              </div>

              <div className="order-1 grid min-w-0 content-start gap-4 lg:order-none">
                <div className="rounded-2xl border border-[#D9D8D1] bg-[#FCF6EF] p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-extrabold text-[#101412]">{bn ? "আজকের কাজ" : "Today's Tasks"}</h2>
                      <p className="text-xs font-semibold text-[#686D68]">{active.icon} {active.title} · {fmtDate(selectedDate, lang)}</p>
                    </div>
                    <button type="button" onClick={() => { startEditTasks(active); setTab("goals"); }} aria-label={t(lang,"editTasks")} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#E9F4C4] text-[#0B362A]">↗</button>
                  </div>
                  <div className="mt-3 grid gap-2">
                    {(active.blocks || []).map((b) => {
                      const done = entry.done.includes(b.id);
                      const mins = done ? (entry.minutes[b.id] || b.minutes) : b.minutes;
                      return (
                        <button key={b.id} type="button" onClick={() => toggleBlock(active, b, !done)} aria-pressed={done}
                          className="flex items-center gap-2.5 rounded-xl border border-[#D9D8D1] bg-white px-3 py-2.5 text-left">
                          <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg border-2 text-xs font-bold ${done ? "border-[#0B362A] bg-[#0B362A] text-[#DDF491]" : "border-[#0B362A]/25 text-transparent"}`}>✓</span>
                          <span className={`min-w-0 flex-1 truncate text-sm font-bold ${done ? "text-[#686D68] line-through" : "text-[#101412]"}`}>{b.title || b.name}</span>
                          <span className="shrink-0 text-xs font-bold text-[#0B362A]">{fmtMinutes(mins, lang)}</span>
                        </button>
                      );
                    })}
                  </div>
                  <button type="button" onClick={() => { startEditTasks(active); setTab("goals"); }}
                    className="mt-3 w-full rounded-xl bg-[#0B362A] py-3 text-sm font-bold text-white transition hover:bg-[#174B3B]">
                    {bn ? "নতুন কাজ যোগ করুন" : "Add New Task"}
                  </button>
                </div>

                <StudentSummary />

                <div className="rounded-2xl border border-[#D9D8D1] bg-[#FCF6EF] p-5">
                  <h2 className="font-display text-lg font-extrabold text-[#101412]">📊 {bn ? "সাপ্তাহিক কাজ" : "Weekly Activity"}</h2>
                  <div className="mt-3 flex h-28 items-end gap-2" role="img" aria-label={`${bn ? "এই সপ্তাহে" : "This week"} ${fmtHours(weekMin, lang)}`}>
                    {weekBars.map((x) => (
                      <div key={x.date} className="flex flex-1 flex-col items-center gap-1.5" title={`${fmtDate(x.date, lang)} · ${fmtHours(x.min, lang)}`}>
                        <span className="text-[10px] font-bold text-[#686D68]">{x.min ? fmtHours(x.min, lang) : ""}</span>
                        <div className={`w-full max-w-9 rounded-t-lg ${x.date === today ? "bg-[#DDF491]" : "bg-[#0B362A]"}`} style={{ height: `${Math.max(4, (x.min / weekBarMax) * 72)}px` }} />
                        <span className="text-[11px] font-bold text-[#686D68]">{bn ? ["রবি","সোম","মঙ্গল","বুধ","বৃহঃ","শুক্র","শনি"][new Date(x.date + "T12:00:00").getDay()] : ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][new Date(x.date + "T12:00:00").getDay()]}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#D9D8D1] bg-[#FCF6EF] p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-display text-lg font-extrabold text-[#101412]">★ {bn ? "আসন্ন ধাপ" : "Upcoming Milestones"}</h2>
                    <button type="button" onClick={() => setTab("goals")} className="text-sm font-bold text-[#0B362A]">{bn ? "সব দেখুন" : "View All"} →</button>
                  </div>
                  <div className="mt-4 grid gap-4">
                    {upcomingMilestones.map((m) => (
                      <div key={`${m.goalId}-${m.id}`} className="flex gap-3">
                        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-[#A8C9BA] text-[10px] text-transparent">✓</span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-bold text-[#101412]">{m.title}</span>
                          <span className="block truncate text-xs font-semibold text-[#686D68]">{m.goalTitle}{m.date ? ` · ${fmtDate(m.date, lang)}` : ""}</span>
                        </span>
                      </div>
                    ))}
                    {!upcomingMilestones.length && <p className="text-sm font-semibold text-[#686D68]">{bn ? "আসন্ন ধাপ নেই।" : "No upcoming milestones."}</p>}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#D9D8D1] bg-[#FCF6EF] p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-extrabold text-[#101412]">{bn ? "সময় মাপা" : "Time Tracker"}</h2>
                      <p className="text-xs font-semibold text-[#686D68]">{bn ? "এই সপ্তাহে" : "Week total"}: <b className="text-[#0B362A]">{fmtHours(weekMin, lang)}</b></p>
                    </div>
                    <button type="button" onClick={() => setFocusOpen(true)} className="rounded-full bg-[#E9F4C4] px-3.5 py-1.5 text-xs font-bold text-[#0B362A]">{bn ? "আজ" : "Today"} ▾</button>
                  </div>
                  <div className="relative mx-auto mt-1 h-36 w-36">
                    <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
                      <circle cx="100" cy="100" r="86" fill="none" stroke="#E3E2DB" strokeWidth="6"/>
                      <circle cx="100" cy="100" r="86" fill="none" stroke="#0B362A" strokeWidth="7" strokeLinecap="round"
                        strokeDasharray={2*Math.PI*86} strokeDashoffset={2*Math.PI*86*(1-ringPct)} className="transition-all duration-500"/>
                    </svg>
                    <div className="absolute inset-0 grid place-items-center text-center">
                      <div>
                        <p className="font-display text-3xl font-extrabold tabular-nums text-[#101412]">{bnDigits(`${timerMm}:${timerSs}`, lang)}</p>
                        <p className="text-[11px] font-bold uppercase tracking-widest text-[#686D68]">{timerRunning ? (bn?"চলছে":"Running") : (bn?"মিনিট":"Minutes")}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-end justify-between gap-2">
                    <div className="grid gap-2">
                      <button type="button" onClick={toggleTimer} aria-label={timerRunning ? (bn?"থামান":"Pause") : (bn?"শুরু করুন":"Start")} className="grid h-11 w-11 place-items-center rounded-2xl bg-[#E9F4C4] text-base font-bold text-[#0B362A]">{timerRunning ? "❚❚" : "▶"}</button>
                      <button type="button" onClick={stopTimer} aria-label={bn?"বন্ধ করে আগের সময়ে ফেরান":"Stop and reset"} title={bn?"বন্ধ করে আগের সময়ে ফেরান":"Stop and reset"} className="grid h-11 w-11 place-items-center rounded-2xl bg-[#F4F2E5] text-sm font-bold text-[#0B362A]">■</button>
                    </div>
                    <select aria-label={t(lang,"timerTask")} value={timerTaskId} onChange={(ev) => setTimerTaskId(ev.target.value)}
                      className="min-w-0 flex-1 truncate rounded-full border border-[#D9D8D1] bg-white px-3 py-2 text-xs font-bold text-[#101412] outline-none">
                      {(active.blocks || []).map((b) => <option key={b.id} value={b.id}>{b.title || b.name}</option>)}
                    </select>
                    <button type="button" onClick={() => adjustTimer(-5)} aria-label={bn?"৫ মিনিট কমান":"Subtract 5 minutes"} className="grid h-11 w-10 shrink-0 place-items-center rounded-2xl bg-[#F4F2E5] text-xl font-bold text-[#0B362A]">−</button>
                    <button type="button" onClick={() => adjustTimer(5)} aria-label={bn?"৫ মিনিট বাড়ান":"Add 5 minutes"} className="grid h-11 w-10 shrink-0 place-items-center rounded-2xl bg-[#0B362A] text-xl font-bold text-[#DDF491]">+</button>
                  </div>
                  {timerDoneMsg && <p className="mt-3 text-center text-sm font-bold text-[#0B362A]">{timerDoneMsg}</p>}
                </div>
              </div>
            </div>
          </section>
          )}

          <div className={tab === "goals" ? "" : "hidden"}>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-ember-500">{lang === "bn" ? "আজকের Board" : "Today's board"}</p><h2 className="headline mt-1 text-3xl text-ink-900 sm:text-3xl">{t(lang, "goals")}</h2></div>
            <span className="rounded-full border border-ink-900/10 bg-volt-400/25 px-3 py-1 text-xs font-bold text-ink-900/60">{bnDigits(liveGoals.length, lang)}</span>
            <button onClick={() => openCreate()} className="grad-btn ml-auto rounded-full px-6 py-3 font-display text-sm font-bold tracking-wide">
              + {t(lang, "newGoal")}
            </button>
          </div>
          <div className="mt-4 flex gap-4 overflow-x-auto pb-3">
            {shownGoals.map((g) => {
              const isActive = active?._id === g._id;
              const pct = goalProgress(g, restDays);
              return (
                <div
                  key={g._id}
                  onClick={() => { setActiveId(g._id); setEditingTasks(false); setTaskError(""); setTab("today"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                  className={`group relative w-80 max-w-[85vw] shrink-0 cursor-pointer overflow-hidden rounded-3xl border bg-cream-50 text-left shadow-[0_24px_50px_-28px_rgba(16,20,18,0.55)] transition duration-300 hover:-translate-y-1.5 ${isActive ? "border-volt-500 ring-4 ring-volt-400/40" : "border-ink-900/10"}`}
                >
                  <span className="absolute right-3 top-3 z-20">
                    <GoalMenu goal={g} lang={lang} light onEdit={openEditGoal} onArchive={archiveGoal} onDelete={deleteGoal} />
                  </span>
                  <span className="pitch-art relative block h-36 text-white">
                    <span className="absolute -right-3 -top-7 select-none text-[7rem] opacity-20" aria-hidden="true">{g.icon}</span>
                    <span className="relative flex h-full flex-col p-5">
                      <span className="flex items-start justify-between gap-3">
                        <span className="sticker bg-volt-400 text-[#DDF491]">{g.icon} {g.category}</span>
                        <span className="mr-11 rounded-full bg-cream-50/95 px-3 py-1 text-xs font-bold text-ink-900">★ {bnDigits(pct, lang)}%</span>
                      </span>
                      <span className="mt-auto flex items-end justify-between gap-3">
                        <span className="min-w-0">
                          <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-volt-300">{lang === "bn" ? "Day by Day" : "Day by day"}</span>
                          <span className="display mt-1 block truncate text-xl text-white">{g.title}</span>
                        </span>
                        {daysLeft(g) !== null && (
                          <span className="shrink-0 rounded-2xl bg-ember-500 px-3 py-2 text-center leading-none text-white shadow-lg">
                            <span className="block text-base font-bold">{bnDigits(daysLeft(g), lang)}</span>
                            <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-widest">{t(lang, "daysLeft")}</span>
                          </span>
                        )}
                      </span>
                    </span>
                  </span>
                  <span className="block p-5">
                    <span className="block h-2.5 overflow-hidden rounded-full bg-ink-900/10">
                      <span className="block h-full rounded-full bg-gradient-to-r from-ink-800 to-volt-400 transition-all" style={{ width: `${pct}%` }} />
                    </span>
                    <span className="mt-2 block text-xs font-bold text-ink-900/60">
                      {bnDigits(pct, lang)}% {t(lang, "progress")}{isActive ? ` · ● ${t(lang, "activeGoal")}` : ""}
                    </span>
                    <span className="btn-dark mt-4 w-full px-5 py-3 text-sm">
                      <span>{t(lang, "today")}</span>
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-volt-400 font-bold text-ink-900 transition group-hover:translate-x-1">→</span>
                    </span>
                  </span>
                </div>
              );
            })}
            {!goals.length && !loadError && (
              <div className="glass-panel w-full rounded-[1.8rem] p-5 text-center">
                <Logo size={72} className="mx-auto" />
                <p className="font-display mt-3 text-2xl font-bold text-ink-900">{t(lang, "noGoals")}</p>
                <p className="mx-auto mt-1 max-w-md text-sm text-ink-900/60">{t(lang, "noGoalsHint")}</p>
                <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                  {TEMPLATES.map((tpl) => (
                    <button key={tpl.key} onClick={() => openCreate(tpl.key)}
                      className="ghost-btn rounded-full px-5 py-3 font-display text-sm font-bold">
                      {tpl.icon} {lang === "bn" ? tpl.titleBn : tpl.titleEn}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {archivedGoals.length > 0 && (
            <section className="mt-2 rounded-[1.8rem] border border-ink-900/10 bg-ink-900/5 p-5">
              <h3 className="font-display text-base font-bold text-ink-900">🗄️ {t(lang, "archivedGoals")} · {bnDigits(archivedGoals.length, lang)}</h3>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {archivedGoals.map((g) => (
                  <button key={g._id} onClick={() => { setActiveId(g._id); setEditingTasks(false); }}
                    className={`rounded-full px-5 py-2.5 text-sm font-bold transition ${active?._id === g._id ? "bg-ink-900 text-volt-300" : "border border-ink-900/15 bg-cream-50 text-ink-900 hover:bg-volt-400"}`}>
                    {g.icon} {g.title} · {bnDigits(goalProgress(g, restDays), lang)}%
                  </button>
                ))}
              </div>
            </section>
          )}

          {active && (
            <section className="panel mt-5 rounded-3xl p-5 sm:p-7">
              <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.4fr]">
                <div className="text-center lg:text-left">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-ember-500">⏳ {t(lang, "examCountdown")} · {active.icon} {active.title}</p>
                  {active.endDate && countdown !== null ? (
                    countdown > 0 ? (<>
                      <p className="display mt-2 text-7xl leading-none text-ink-900">{bnDigits(countdown, lang)}</p>
                      <p className="mt-1 text-sm font-semibold text-ink-900/60">{t(lang, "daysRemaining")} · {t(lang, "examOn")}: {fmtDate(active.endDate, lang)}</p>
                    </>) : countdown === 0 ? (
                      <p className="display mt-3 text-3xl text-volt-400">{t(lang, "examToday")}</p>
                    ) : (
                      <p className="display mt-3 text-3xl text-ink-900/60">{t(lang, "examPassed")}</p>
                    )
                  ) : (
                    <p className="mt-3 text-sm font-semibold text-ink-900/60">{lang === "bn" ? "শেষ তারিখ বসালে এখানে দিন গোনা দেখাবে।" : "Set an end date to see the countdown here."}</p>
                  )}
                  <p className="mt-3 text-sm font-semibold text-ink-900/60">{bnDigits(goalProgress(active, restDays), lang)}% {t(lang, "progress")}</p>
                  <div className="mx-auto mt-2 h-2.5 max-w-xs overflow-hidden rounded-full bg-ink-900/10 lg:mx-0">
                    <div className="h-full rounded-full bg-gradient-to-r from-ink-800 to-volt-400 transition-all" style={{ width: `${goalProgress(active, restDays)}%` }} />
                  </div>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-ink-900">🏔️ {lang === "bn" ? "চূড়ায় যাওয়ার ধাপ" : "Steps to the summit"}</h3>
                  {(active.milestones || []).length ? (
                    <ol className="relative mt-4 grid gap-1 border-l-2 border-dashed border-ink-900/15 pl-0">
                      {[...(active.milestones || [])].sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999")).map((m, i, arr) => {
                        const isNext = !m.done && arr.slice(0, i).every((x) => x.done);
                        return (
                          <li key={m.id} className="relative pl-8">
                            <button type="button" aria-pressed={m.done}
                              onClick={() => updateGoal({ ...active, milestones: active.milestones.map((x) => x.id === m.id ? { ...x, done: !x.done, completedAt: !x.done ? today : undefined } : x) })}
                              className={`absolute -left-[13px] top-2 grid h-6 w-6 place-items-center rounded-full border-2 text-xs font-bold transition ${m.done ? "border-volt-400 bg-volt-400 text-white" : isNext ? "border-[#DDF491] bg-[#DDF491] text-white shadow" : "border-ink-900/20 bg-cream-50 text-transparent"}`}>
                              ✓
                            </button>
                            <div className={`rounded-2xl px-4 py-2.5 ${isNext ? "bg-[#DDF491]/10" : ""}`}>
                              <p className={`font-semibold ${m.done ? "text-ink-900/50 line-through" : "text-ink-900"}`}>{m.title}</p>
                              <p className="text-xs font-semibold text-ink-900/50">
                                {m.date ? fmtDate(m.date, lang) : ""}{isNext ? ` · ${lang === "bn" ? "পরের ধাপ" : "Next step"}` : m.done ? ` · ${lang === "bn" ? "হয়ে গেছে" : "Done"}` : ""}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  ) : (
                    <p className="mt-3 text-sm font-semibold text-ink-900/60">{lang === "bn" ? "এখনো কোনো ধাপ নেই। নিচে ধাপ যোগ করুন।" : "No steps yet. Add milestones below."}</p>
                  )}
                </div>
              </div>
            </section>
          )}

          </div>

          {active && entry && (
            <div id="goal-details" className={`mt-3 grid items-start gap-4 ${tab === "goals" || tab === "more" ? "" : "hidden"} ${tab === "goals" ? "lg:grid-cols-[1fr_1.55fr]" : "lg:grid-cols-[1.55fr_1fr]"}`}>
              <div className={`grid min-w-0 content-start gap-4 ${tab === "goals" ? "" : "hidden"}`}>
                <MountainCard
                  pct={selectedPct}
                  streakDays={streak(goals, restDays)}
                  todayLabel={fmtHours(todayMin, lang)}
                  weekLabel={fmtHours(weekMin, lang)}
                  title={`${active.icon} ${active.title}`}
                  lang={lang}
                  restLabel={isRestDay(selectedDate, restDays) ? t(lang, "restDay") : ""}
                />
                {active.endDate && countdown !== null && countdown >= 0 && (
                  <button type="button" onClick={() => setTab("goals")} className="panel hidden rounded-[1.6rem] px-5 py-4 text-left lg:block">
                    <span className="text-xs font-bold uppercase tracking-[0.14em] text-ember-500">⏳ {t(lang, "examCountdown")}</span>
                    <span className="mt-1 flex items-baseline gap-2">
                      <span className="display text-3xl text-ink-900">{bnDigits(countdown, lang)}</span>
                      <span className="text-sm font-semibold text-ink-900/60">{t(lang, "daysRemaining")} · {fmtDate(active.endDate, lang)}</span>
                    </span>
                  </button>
                )}
              </div>
              <section className={`panel min-w-0 rounded-3xl p-5 sm:p-6 ${tab === "goals" ? "" : "hidden"}`}>
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="font-display min-w-0 text-xl font-bold text-ink-900">{active.icon} {active.title}</h3>
                  <span className="rounded-full bg-volt-400 px-3 py-1 text-xs font-bold text-ink-900">
                    {fmtHours(entry.totalMinutes, lang)} / {fmtHours(active.dailyTargetMinutes || 0, lang)}
                  </span>
                  {active.archived && <span className="rounded-full bg-ink-900 px-3 py-1 text-xs font-bold text-volt-300">🗄️ {t(lang, "archived")}</span>}
                  <div className="ml-auto flex flex-wrap items-center gap-2">
                    <button onClick={() => openEditGoal(active)}
                      className="rounded-full border border-ink-900/20 bg-cream-50 px-4 py-1.5 text-sm font-bold text-ink-900 transition hover:border-ink-900 hover:bg-volt-400">
                      ✏️ {t(lang, "editGoal")}
                    </button>
                    {!editingTasks && (
                      <button onClick={() => startEditTasks(active)}
                        className="rounded-full border border-ink-900/20 bg-cream-50 px-4 py-1.5 text-sm font-bold text-ink-900 transition hover:border-ink-900 hover:bg-volt-400">
                        ✏️ {t(lang, "editTasks")}
                      </button>
                    )}
                    <div className="relative">
                      <button type="button" onClick={() => setGoalMenuOpen((v) => !v)} aria-haspopup="menu" aria-expanded={goalMenuOpen}
                        aria-label={lang === "bn" ? "আরও কাজ" : "More actions"}
                        className="grid h-9 w-9 place-items-center rounded-full border border-ink-900/20 bg-cream-50 text-lg font-bold text-ink-900 transition hover:border-ink-900">⋯</button>
                      {goalMenuOpen && (
                        <div role="menu" className="absolute right-0 top-full z-40 mt-2 w-52 overflow-hidden rounded-2xl border border-ink-900/10 bg-cream-50 p-1.5 shadow-xl">
                          <button role="menuitem" onClick={() => { setGoalMenuOpen(false); if (active.archived || window.confirm(lang === "bn" ? "এই Goal-টা Archive করবেন? পরে ফেরত আনা যাবে।" : "Archive this goal? You can bring it back later.")) updateGoal({ ...active, archived: !active.archived }); }}
                            className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-ink-900 transition hover:bg-ink-900/5">
                            🗄️ {active.archived ? t(lang, "unarchive") : t(lang, "archive")}
                          </button>
                          <button role="menuitem" onClick={() => { setGoalMenuOpen(false); deleteGoal(active); }}
                            className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-red-700 transition hover:bg-red-50">
                            🗑️ {t(lang, "delete")}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                {active.description && <p className="mt-2 text-sm font-semibold text-ink-900/60">{active.description}</p>}

                <div className="mt-4 flex flex-wrap items-end gap-3 rounded-3xl border border-ink-900/10 bg-ink-900/5 px-4 py-3">
                  <div className="min-w-0">
                    <label htmlFor="pick-date" className="field-label">📅 {selectedDate === today ? t(lang, "pickDate") : t(lang, "backfill")}</label>
                    <input id="pick-date" type="date" value={selectedDate} max={today} min={active.startDate || undefined}
                      onChange={(ev) => ev.target.value && setSelectedDate(ev.target.value > today ? today : ev.target.value)}
                      className="field !w-auto max-w-full" />
                  </div>
                  {selectedDate !== today && (
                    <button onClick={() => setSelectedDate(today)} className="grad-btn rounded-full px-5 py-2.5 font-display text-sm font-bold">
                      ← {t(lang, "backToToday")}
                    </button>
                  )}
                  <p className="text-sm font-bold text-ink-900/60">
                    {selectedDate === today ? `${t(lang, "today")} · ${fmtDate(today, lang)}` : `${t(lang, "viewingDay")}: ${fmtDate(selectedDate, lang)}`}
                    {isRestDay(selectedDate, restDays) ? ` · 🌙 ${t(lang, "restDay")}` : ""}
                  </p>
                </div>

                <div className="mt-4 h-3 overflow-hidden rounded-full bg-ink-900/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-ink-800 via-volt-500 to-volt-400 transition-all" style={{ width: `${selectedPct}%` }} />
                </div>
                {editingTasks ? (
                  <div className="mt-5 rounded-[1.8rem] border border-volt-500/60 bg-volt-400/15 p-4 sm:p-5">
                    <p className="font-display text-base font-bold text-ink-900">✏️ {t(lang, "dailyTasks")}</p>
                    <p className="mt-1 text-sm font-semibold text-ink-900/60">{t(lang, "editTasksHint")}</p>
                    <div className="mt-4">
                      <TaskEditor blocks={taskDraft} onChange={(next) => { setTaskDraft(next); setTaskError(""); }} lang={lang} />
                    </div>
                    {taskError && (
                      <p className="mt-3 rounded-2xl border border-red-300 bg-red-500/10 px-4 py-2.5 text-sm font-bold text-red-700">{taskError}</p>
                    )}
                    <div className="mt-4 flex flex-wrap justify-end gap-2.5">
                      <button onClick={() => { setEditingTasks(false); setTaskError(""); }} className="ghost-btn rounded-full px-6 py-3 font-display text-sm font-bold">{t(lang, "cancel")}</button>
                      <button onClick={() => saveTasks(active)} className="grad-btn rounded-full px-7 py-3 font-display text-sm font-bold">{t(lang, "saveTasks")} →</button>
                    </div>
                  </div>
                ) : (
                <div className="mt-5 grid gap-3">
                  {(active.blocks || []).map((block) => {
                    const done = entry.done.includes(block.id);
                    return (
                      <div key={block.id} className={`flex flex-wrap items-center gap-3 rounded-3xl border px-4 py-3.5 transition ${done ? "done-task border-volt-500/40" : "border-ink-900/10 bg-ink-900/5"}`}>
                        <SummitCheck checked={done} onChange={(c) => toggleBlock(active, block, c)}>
                          <span className={`font-bold ${done ? "line-through opacity-60" : ""}`}>{block.title}</span>
                        </SummitCheck>
                        <div className="ml-auto flex items-center gap-2">
                          <input
                            type="number" min="0" max="1440"
                            aria-label={t(lang, "minutesForTask")}
                            value={minuteDrafts[block.id] ?? String(entry.minutes[block.id] || block.minutes)}
                            onChange={(ev) => setBlockMinutes(active, block, ev.target.value, entry)}
                            className="field !h-11 !w-24 text-center font-bold"
                          />
                          <span className="text-xs font-bold uppercase tracking-wide text-ink-900/60">{t(lang, "minutes")}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                )}
                <div className="mt-5 w-full">
                  <label htmlFor="day-note" className="field-label">{t(lang, "note")} · {fmtDate(selectedDate, lang)}</label>
                  <textarea
                    id="day-note"
                    value={entry.note || ""}
                    onChange={(ev) => setEntryFor(active, selectedDate, { ...entry, note: ev.target.value })}
                    className="field w-full"
                    placeholder={lang === "bn" ? "আজ কী শিখলেন, কোথায় আটকালেন…" : "What did you learn today, where did you get stuck…"}
                  />
                </div>

                <div className="mt-5 rounded-3xl border border-ink-900/10">
                  <button type="button" onClick={() => toggleSection("mood")} aria-expanded={!!openSections.mood}
                    className="flex w-full items-center justify-between px-4 py-3 text-left font-display text-sm font-bold text-ink-900">
                    <span>💭 {t(lang, "mood")} · 📔 {t(lang, "diary")}</span><span aria-hidden="true">{openSections.mood ? "▾" : "▸"}</span>
                  </button>
                  {openSections.mood && (
                <div className="grid gap-4 px-4 pb-4 sm:grid-cols-[auto_1fr] sm:items-start">
                  <div>
                    <p className="field-label">{t(lang, "mood")}</p>
                    <div className="flex gap-1.5">
                      {MOODS.map((mood) => (
                        <button key={mood} type="button" aria-pressed={entry.mood === mood} aria-label={mood}
                          onClick={() => setEntryFor(active, selectedDate, { ...entry, mood: entry.mood === mood ? "" : mood })}
                          className={`grid h-11 w-11 place-items-center rounded-2xl border text-xl transition ${entry.mood === mood ? "border-volt-500 bg-volt-400 shadow-glow" : "border-ink-900/10 bg-ink-900/5 hover:bg-volt-400/40"}`}>
                          {mood}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1 text-xs font-semibold text-ink-900/50">{t(lang, "moodHint")}</p>
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="day-diary" className="field-label">📔 {t(lang, "diary")}</label>
                    <textarea id="day-diary" value={entry.diary || ""}
                      onChange={(ev) => setEntryFor(active, selectedDate, { ...entry, diary: ev.target.value })}
                      className="field w-full" placeholder={t(lang, "diaryHint")} />
                  </div>
                </div>
                  )}
                </div>

                <div className="mt-6 border-t border-ink-900/10 pt-5">
                  <h4 className="font-display text-base font-bold text-ink-900">🏁 {t(lang, "milestones")}</h4>
                  <div className="mt-3 grid gap-2">
                    {(active.milestones || []).map((m) => (
                      <div key={m.id} className={`rounded-2xl border px-4 py-2.5 ${m.done ? "done-task border-volt-500/40" : "border-ink-900/10 bg-ink-900/5"}`}>
                        {editingMilestoneId === m.id ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <input type="text" aria-label={t(lang, "milestoneTitle")} value={milestoneDraft.title}
                              onChange={(ev) => setMilestoneDraft({ ...milestoneDraft, title: ev.target.value })}
                              className="field min-w-0 flex-1" />
                            <input type="date" aria-label={t(lang, "milestoneDate")} value={milestoneDraft.date}
                              onChange={(ev) => setMilestoneDraft({ ...milestoneDraft, date: ev.target.value })}
                              className="field !w-auto max-w-full" />
                            <button onClick={() => {
                              updateGoal({ ...active, milestones: active.milestones.map((x) => x.id === m.id ? { ...x, title: milestoneDraft.title.trim() || x.title, date: milestoneDraft.date } : x) });
                              setEditingMilestoneId(null);
                            }} className="grad-btn rounded-full px-4 py-2 font-display text-sm font-bold">{t(lang, "saveTasks")}</button>
                            <button onClick={() => setEditingMilestoneId(null)} className="ghost-btn rounded-full px-4 py-2 font-display text-sm font-bold">{t(lang, "cancel")}</button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <SummitCheck checked={m.done}
                              onChange={(c) => updateGoal({ ...active, milestones: active.milestones.map((x) => x.id === m.id ? { ...x, done: c, completedAt: c ? today : undefined } : x) })}>
                              <span className={m.done ? "line-through opacity-60" : ""}>{m.title}{m.date ? ` · ${fmtDate(m.date, lang)}` : ""}</span>
                            </SummitCheck>
                            <div className="ml-auto flex shrink-0 gap-1.5">
                              <button onClick={() => { setEditingMilestoneId(m.id); setMilestoneDraft({ title: m.title, date: m.date || "" }); }}
                                className="rounded-full border border-ink-900/15 bg-cream-50 px-3.5 py-1 text-xs font-bold text-ink-900 transition hover:bg-volt-400">{t(lang, "edit")}</button>
                              <button onClick={() => updateGoal({ ...active, milestones: active.milestones.filter((x) => x.id !== m.id) })}
                                className="rounded-full border border-red-300 bg-red-500/10 px-3.5 py-1 text-xs font-bold text-red-700 transition hover:bg-red-500/20">{t(lang, "delete")}</button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <input type="text" placeholder={t(lang, "milestoneTitle")} value={newMilestone.title}
                      onChange={(ev) => setNewMilestone({ ...newMilestone, title: ev.target.value })}
                      className="field min-w-0 flex-1" />
                    <input type="date" aria-label={t(lang, "milestoneDate")} value={newMilestone.date}
                      onChange={(ev) => setNewMilestone({ ...newMilestone, date: ev.target.value })}
                      className="field !w-auto max-w-full" />
                    <button disabled={!newMilestone.title.trim()}
                      onClick={() => { updateGoal({ ...active, milestones: [...(active.milestones || []), { id: uid(), title: newMilestone.title.trim(), date: newMilestone.date, done: false }] }); setNewMilestone({ title: "", date: "" }); }}
                      className="grad-btn h-12 shrink-0 rounded-xl px-5 font-display text-sm font-bold disabled:cursor-not-allowed">
                      + {t(lang, "addMilestone")}
                    </button>
                  </div>
                </div>

                <div className="mt-6 border-t border-ink-900/10 pt-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <h4 className="font-display text-base font-bold text-ink-900">📚 {t(lang, "topics")}</h4>
                    <button type="button" onClick={() => toggleSection("topics")} aria-expanded={!!openSections.topics} className="rounded-full border border-ink-900/15 px-3 py-1 text-xs font-bold text-ink-900">{openSections.topics ? "▾" : "▸"} {openSections.topics ? (lang === "bn" ? "বন্ধ করুন" : "Close") : (lang === "bn" ? "খুলুন" : "Open")}</button>
                    <span className="rounded-full bg-volt-400 px-3 py-1 text-xs font-bold text-white">
                      {t(lang, "topicsProgress")}: {bnDigits(topicsDone, lang)}/{bnDigits(topics.length, lang)} · {bnDigits(topicsPct, lang)}%
                    </span>
                    {!topics.length && seedTopics(active.category).length > 0 && (
                      <button onClick={() => updateGoal({ ...active, topics: seedTopics(active.category) })}
                        className="ghost-btn ml-auto rounded-full px-4 py-2 text-sm font-bold">{t(lang, "seedTopics")}</button>
                    )}
                  </div>
                  {openSections.topics && (<>
                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-ink-900/10">
                    <div className="h-full rounded-full bg-gradient-to-r from-ink-800 via-volt-500 to-volt-400 transition-all" style={{ width: `${topicsPct}%` }} />
                  </div>
                  {!topics.length && <p className="mt-3 text-sm font-semibold text-ink-900/60">{t(lang, "noTopics")} — {t(lang, "topicsEmptyHint")}</p>}
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {topics.map((topic) => (
                      <div key={topic.id} className={`flex items-center gap-2 rounded-2xl border px-4 py-2.5 ${topic.done ? "done-task border-volt-500/40" : "border-ink-900/10 bg-ink-900/5"}`}>
                        <SummitCheck checked={topic.done}
                          onChange={(c) => updateGoal({ ...active, topics: topics.map((x) => x.id === topic.id ? { ...x, done: c } : x) })}>
                          <span className={topic.done ? "line-through opacity-60" : ""}>{topic.title}</span>
                        </SummitCheck>
                        <button onClick={() => updateGoal({ ...active, topics: topics.filter((x) => x.id !== topic.id) })}
                          aria-label={t(lang, "delete")}
                          className="ml-auto grid h-7 w-7 shrink-0 place-items-center rounded-full border border-red-300 bg-red-500/10 font-bold text-red-700 transition hover:bg-red-500/20">×</button>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <input type="text" placeholder={t(lang, "topicName")} value={newTopic}
                      onChange={(ev) => setNewTopic(ev.target.value)}
                      onKeyDown={(ev) => { if (ev.key === "Enter" && newTopic.trim()) { updateGoal({ ...active, topics: [...topics, { id: uid(), title: newTopic.trim(), done: false }] }); setNewTopic(""); } }}
                      className="field min-w-0 flex-1" />
                    <button disabled={!newTopic.trim()}
                      onClick={() => { updateGoal({ ...active, topics: [...topics, { id: uid(), title: newTopic.trim(), done: false }] }); setNewTopic(""); }}
                      className="grad-btn h-12 shrink-0 rounded-xl px-5 font-display text-sm font-bold disabled:cursor-not-allowed">
                      + {t(lang, "addTopic")}
                    </button>
                  </div>
                  </>)}
                </div>
              </section>

              <div className={`grid min-w-0 content-start gap-4 ${tab === "more" ? "lg:col-span-2 lg:grid-cols-2" : "hidden"}`}>
                {active.endDate && countdown !== null && (
                  <section className={`rounded-3xl p-6 text-center text-white ${countdown <= 7 ? "bg-gradient-to-br from-red-600 to-ember-500" : "pitch-art"}`}>
                    <h3 className="relative font-display text-base font-bold tracking-wide text-white">⏳ {t(lang, "examCountdown")}</h3>
                    {countdown > 0 ? (
                      <>
                        <p className="display relative mt-2 text-7xl text-volt-400">{bnDigits(countdown, lang)}</p>
                        <p className="relative text-sm font-bold tracking-widest text-cream-100/85">{t(lang, "daysRemaining")}</p>
                      </>
                    ) : countdown === 0 ? (
                      <p className="display relative mt-3 text-3xl text-volt-400">{t(lang, "examToday")}</p>
                    ) : (
                      <p className="display relative mt-3 text-3xl text-volt-400">{t(lang, "examPassed")}</p>
                    )}
                    <p className="relative mt-2 text-sm font-bold text-cream-100/80">{t(lang, "examOn")}: {fmtDate(active.endDate, lang)}</p>
                    {countdown > 0 && countdown <= 7 && <p className="relative mt-1 text-sm font-bold text-white">{t(lang, "urgentNote")}</p>}
                  </section>
                )}

                <section className="pitch-art rounded-3xl p-6 text-center text-white">
                  <h3 className="relative font-display text-base font-bold tracking-wide text-white">⏱️ {t(lang, "focus")}</h3>
                  <p className="display relative mt-3 text-3xl tabular-nums text-volt-400">
                    {bnDigits(String(Math.floor(timerSeconds / 60)).padStart(2, "0"), lang)}:{bnDigits(String(timerSeconds % 60).padStart(2, "0"), lang)}
                  </p>
                  <div className="relative mx-auto mt-4 max-w-xs text-left">
                    <label htmlFor="timer-task" className="field-label !text-cream-100/80">{t(lang, "timerTask")}</label>
                    <select id="timer-task" value={timerTaskId} onChange={(ev) => setTimerTaskId(ev.target.value)} className="field w-full">
                      {(active.blocks || []).map((b) => <option key={b.id} value={b.id}>{b.title} ({fmtMinutes(b.minutes, lang)})</option>)}
                    </select>
                  </div>
                  <div className="relative mt-4 flex flex-wrap justify-center gap-2">
                    <button onClick={() => { if (!timerRunning) toggleTimer(); setFocusOpen(true); }} className="grad-btn rounded-full px-7 py-3 font-display text-sm font-bold tracking-wide">
                      {timerRunning ? (lang === "bn" ? "গাঢ় পর্দা" : "Focus screen") : timerSeconds > 0 && timerSeconds < timerPlanned * 60 ? t(lang, "resume") : t(lang, "start")}
                    </button>
                    {timerRunning && (
                      <button onClick={toggleTimer} className="rounded-full border border-white/25 px-6 py-3 font-display text-sm font-bold tracking-wide text-white transition hover:border-volt-400">
                        {t(lang, "pause")}
                      </button>
                    )}
                    <button onClick={stopTimer} className="rounded-full border border-white/25 px-6 py-3 font-display text-sm font-bold tracking-wide text-white transition hover:border-volt-400 hover:text-volt-300">
                      {t(lang, "reset")}
                    </button>
                  </div>
                  <div className="relative mt-3 flex flex-wrap justify-center gap-1.5">
                    {[15, 25, 45, 60].map((m) => (
                      <button key={m} onClick={() => setTimerPreset(m)} className={`relative rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${timerPlanned === m ? "border-volt-400 bg-volt-400 text-ink-900" : "border-white/20 bg-white/5 text-cream-100/85 hover:bg-volt-400 hover:text-ink-900"}`}>
                        {bnDigits(m, lang)}m
                      </button>
                    ))}
                  </div>
                  <div className="relative mx-auto mt-3 flex max-w-xs items-center gap-2">
                    <input type="number" min="1" max="600" aria-label={t(lang, "customMinutes")} placeholder={t(lang, "customMinutes")}
                      value={customMinutes} onChange={(ev) => setCustomMinutes(ev.target.value)}
                      className="field min-w-0 flex-1 text-center font-bold" />
                    <button disabled={!Number(customMinutes)} onClick={() => setTimerPreset(Number(customMinutes))}
                      className="grad-btn h-12 shrink-0 rounded-xl px-4 font-display text-sm font-bold disabled:cursor-not-allowed">
                      {t(lang, "setTimer")}
                    </button>
                  </div>
                  {timerDoneMsg && <p className="relative mt-3 rounded-full bg-volt-400 px-4 py-2 text-sm font-bold text-ink-900">🎉 {timerDoneMsg}</p>}
                </section>

                <section className="panel rounded-3xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold tracking-wide text-ink-900">🗓️ {t(lang, "heatmap")}</h3>
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => shiftMonth(-1)} aria-label={t(lang, "prevMonth")} title={t(lang, "prevMonth")}
                        className="grid h-8 w-8 place-items-center rounded-full border border-ink-900/15 bg-ink-900/5 text-sm font-bold text-ink-900 transition hover:bg-volt-400">‹</button>
                      <button type="button" onClick={() => { setCalMonth(today.slice(0, 7)); setSelectedDate(today); }}
                        className="rounded-full border border-ink-900/15 bg-ink-900/5 px-3 py-1.5 text-xs font-bold text-ink-900 transition hover:bg-volt-400">{t(lang, "calTodayBtn")}</button>
                      <button type="button" onClick={() => shiftMonth(1)} aria-label={t(lang, "nextMonth")} title={t(lang, "nextMonth")}
                        className="grid h-8 w-8 place-items-center rounded-full border border-ink-900/15 bg-ink-900/5 text-sm font-bold text-ink-900 transition hover:bg-volt-400">›</button>
                    </div>
                  </div>
                  <p className="mt-2 text-center font-display text-lg font-bold text-ink-900">{fmtMonth(calFirst, lang)} {bnDigits(calMonth.slice(0, 4), lang)}</p>
                  <div className="mx-auto mt-2 grid w-full max-w-sm grid-cols-7 gap-1">
                    {(lang === "bn" ? ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]).map((w) => (
                      <div key={w} className="py-1 text-center text-[11px] font-bold uppercase tracking-wide text-ink-900/55">{w}</div>
                    ))}
                    {calDays.map((d) => {
                      const m = minutesBetween(liveGoals, d, d);
                      const inMonth = d.slice(0, 7) === calMonth;
                      const rest = isRestDay(d, restDays);
                      const beforeStart = active?.startDate && d < active.startDate;
                      let cls = "bg-ink-900/5 text-ink-900/45";
                      if (m >= 180) cls = "bg-ember-500 text-white";
                      else if (m >= 60) cls = "bg-volt-500 text-ink-900";
                      else if (m > 0) cls = "bg-volt-300 text-ink-900";
                      else if (d < today && !rest && !beforeStart) cls = "bg-[#E5E7EB] text-[#6B7280]";
                      else if (rest && d <= today && !beforeStart) cls = "bg-[#dbeafe] text-ink-900/70";
                      return (
                        <button key={d} type="button" onClick={() => { setSelectedDate(d); if (!inMonth) setCalMonth(d.slice(0, 7)); }}
                          title={`${fmtDate(d, lang)}: ${fmtHours(m, lang)}${rest ? ` · ${t(lang, "restDay")}` : ""}`} aria-label={`${fmtDate(d, lang)}: ${fmtHours(m, lang)}`}
                          className={`relative grid aspect-square place-items-center rounded-lg text-xs font-bold transition hover:scale-105 ${cls} ${inMonth ? "" : "opacity-35"} ${d === selectedDate ? "ring-[3px] ring-ember-500" : d === today ? "ring-[3px] ring-ink-900" : ""}`}>
                          {bnDigits(Number(d.slice(8, 10)), lang)}
                          {rest && <span className="absolute bottom-0.5 right-1 text-[8px] leading-none">🌙</span>}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
                    {[["bg-volt-300", "legendUnderHour"], ["bg-volt-500", "legendOneToThree"], ["bg-ember-500", "legendThreePlus"], ["bg-[#E5E7EB]", "legendMissed"], ["bg-[#dbeafe]", "legendRest"], ["bg-ink-900/5 ring-2 ring-ink-900", "legendTodayRing"]].map(([bg, key]) => (
                      <span key={key} className="flex items-center gap-1.5 text-xs font-bold text-ink-900/70">
                        <span className={`h-3.5 w-3.5 shrink-0 rounded ${bg}`} />
                        {t(lang, key)}
                      </span>
                    ))}
                  </div>
                  <h3 className="font-display mt-6 text-base font-bold tracking-wide text-ink-900">🏅 {t(lang, "badges")}</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {badges(goals, restDays).map((bd) => (
                      <span key={bd.en} className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${bd.got ? "bg-ink-900 text-volt-300" : "border border-ink-900/15 bg-ink-900/5 text-ink-900/45"}`}>
                        {bd.icon} {lang === "bn" ? bd.bn : bd.en}
                      </span>
                    ))}
                  </div>
                  <h3 className="font-display mt-6 text-base font-bold tracking-wide text-ink-900">📔 {t(lang, "recentDiary")}</h3>
                  {recentDiary.length ? (
                    <div className="mt-3 grid gap-2">
                      {recentDiary.map((d) => (
                        <button key={d.date} type="button" onClick={() => setSelectedDate(d.date)}
                          className="rounded-2xl border border-ink-900/10 bg-ink-900/5 px-4 py-2.5 text-left transition hover:bg-volt-400/25">
                          <span className="text-xs font-bold uppercase tracking-wide text-ember-500">{fmtDate(d.date, lang)}{d.mood ? ` · ${d.mood}` : ""}</span>
                          {d.diary && <span className="mt-0.5 block truncate text-sm font-semibold text-ink-900/70">{d.diary}</span>}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-sm font-semibold text-ink-900/50">{t(lang, "noDiary")}</p>
                  )}
                </section>
              </div>
            </div>
          )}

          <div className={tab === "report" ? "" : "hidden"}>
          <section className="panel mt-5 rounded-3xl p-6 sm:p-7">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="font-display text-xl font-bold text-ink-900">📊 {t(lang, "report")}</h3>
              <span className="rounded-full border border-ink-900/10 bg-volt-400/25 px-3 py-1 text-xs font-bold text-ink-900/60">{fmtDate(week.from, lang)} → {fmtDate(week.to, lang)}</span>
              <button onClick={copySummary} className="ghost-btn ml-auto rounded-full px-5 py-2.5 text-sm font-bold">
                {copied ? t(lang, "copied") : t(lang, "copySummary")}
              </button>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                [t(lang, "thisWeek"), fmtHours(weekMin, lang), true],
                [t(lang, "lastWeek"), `${fmtHours(prevMin, lang)} (${weekMin >= prevMin ? "+" : ""}${fmtHours(weekMin - prevMin, lang)})`, false],
                [t(lang, "monthTotal"), fmtHours(monthMin, lang), false],
                [t(lang, "bestDay"), `${bestDay.date === "-" ? "-" : fmtDate(bestDay.date, lang)} · ${fmtHours(bestDay.min, lang)}`, false],
              ].map(([label, value, hot]) => (
                <div key={label} className={`rounded-3xl border p-5 ${hot ? "border-transparent bg-volt-400" : "border-ink-900/10 bg-ink-900/5"}`}>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ember-500">{label}</p>
                  <p className="font-display mt-1.5 break-words text-3xl font-bold text-ink-900">{value}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
              <div>
                <p className="font-display text-sm font-bold tracking-widest text-ink-900">📊 {lang === "bn" ? "সপ্তাহের সময়" : "This week's time"}</p>
                <div className="mt-4 flex h-40 items-end gap-2 sm:gap-3" role="img" aria-label={lang === "bn" ? "সপ্তাহের প্রতিদিনের সময়ের দণ্ডচিত্র" : "Bar chart of each day this week"}>
                  {Array.from({ length: 7 }, (_, i) => addDays(week.from, i)).map((d) => {
                    const m = minutesBetween(liveGoals, d, d);
                    const max = Math.max(60, ...Array.from({ length: 7 }, (_, i) => minutesBetween(liveGoals, addDays(week.from, i), addDays(week.from, i))));
                    const wd = new Date(d + "T12:00:00").getDay();
                    return (
                      <div key={d} className="flex min-w-0 flex-1 flex-col items-center gap-1.5" title={`${fmtDate(d, lang)}: ${fmtHours(m, lang)}`}>
                        <span className="text-[11px] font-bold text-ink-900/55">{m ? fmtHours(m, lang) : ""}</span>
                        <div className={`w-full max-w-12 rounded-t-xl transition-all ${d === today ? "bg-[#DDF491]" : "bg-volt-400"}`} style={{ height: `${Math.max(4, (m / max) * 104)}px` }} />
                        <span className={`text-xs font-bold ${d === today ? "text-ember-500" : "text-ink-900/55"}`}>
                          {(lang === "bn" ? ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"])[wd]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-display text-sm font-bold tracking-widest text-ink-900">🗓️ {fmtMonth(calFirst, lang)} {bnDigits(calMonth.slice(0, 4), lang)}</p>
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => shiftMonth(-1)} aria-label={t(lang, "prevMonth")} className="grid h-8 w-8 place-items-center rounded-full border border-ink-900/15 bg-ink-900/5 text-sm font-bold text-ink-900 transition hover:bg-volt-400">‹</button>
                    <button type="button" onClick={() => { setCalMonth(today.slice(0, 7)); setSelectedDate(today); }} className="rounded-full border border-ink-900/15 bg-ink-900/5 px-3 py-1.5 text-xs font-bold text-ink-900 transition hover:bg-volt-400">{t(lang, "calTodayBtn")}</button>
                    <button type="button" onClick={() => shiftMonth(1)} aria-label={t(lang, "nextMonth")} className="grid h-8 w-8 place-items-center rounded-full border border-ink-900/15 bg-ink-900/5 text-sm font-bold text-ink-900 transition hover:bg-volt-400">›</button>
                  </div>
                </div>
                <div className="mx-auto mt-3 grid w-full max-w-sm grid-cols-7 gap-1">
                  {(lang === "bn" ? ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]).map((w) => (
                    <div key={w} className="py-1 text-center text-[11px] font-bold uppercase tracking-wide text-ink-900/55">{w}</div>
                  ))}
                  {calDays.map((d) => {
                    const m = minutesBetween(liveGoals, d, d);
                    const inMonth = d.slice(0, 7) === calMonth;
                    const rest = isRestDay(d, restDays);
                    const beforeStart = active?.startDate && d < active.startDate;
                    let cls = "bg-ink-900/5 text-ink-900/45";
                    if (m >= 180) cls = "bg-ember-500 text-white";
                    else if (m >= 60) cls = "bg-volt-500 text-white";
                    else if (m > 0) cls = "bg-volt-300 text-ink-900";
                    else if (d < today && !rest && !beforeStart) cls = "bg-[#E5E7EB] text-[#6B7280]";
                    else if (rest && d <= today && !beforeStart) cls = "bg-[#dbeafe] text-ink-900/70";
                    return (
                      <button key={d} type="button" onClick={() => { setSelectedDate(d); if (!inMonth) setCalMonth(d.slice(0, 7)); setTab("today"); }}
                        title={`${fmtDate(d, lang)}: ${fmtHours(m, lang)}${rest ? ` · ${t(lang, "restDay")}` : ""}`} aria-label={`${fmtDate(d, lang)}: ${fmtHours(m, lang)}`}
                        className={`relative grid aspect-square place-items-center rounded-lg text-xs font-bold transition hover:scale-105 ${cls} ${inMonth ? "" : "opacity-35"} ${d === selectedDate ? "ring-[3px] ring-ember-500" : d === today ? "ring-[3px] ring-ink-900" : ""}`}>
                        {bnDigits(Number(d.slice(8, 10)), lang)}
                        {rest && <span className="absolute bottom-0.5 right-1 text-[8px] leading-none">🌙</span>}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
                  {[["bg-volt-300", "legendUnderHour"], ["bg-volt-500", "legendOneToThree"], ["bg-ember-500", "legendThreePlus"], ["bg-[#E5E7EB]", "legendMissed"], ["bg-[#dbeafe]", "legendRest"], ["bg-ink-900/5 ring-2 ring-ink-900", "legendTodayRing"]].map(([bg, key]) => (
                    <span key={key} className="flex items-center gap-1.5 text-xs font-bold text-ink-900/70">
                      <span className={`h-3.5 w-3.5 shrink-0 rounded ${bg}`} />{t(lang, key)}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <p className="mt-6 font-display text-sm font-bold tracking-widest text-ink-900">{t(lang, "perGoal")}</p>
            <div className="mt-3 grid gap-3">
              {liveGoals.map((g) => {
                const m = minutesBetween([g], week.from, week.to);
                return (
                  <div key={g._id} className="grid items-center gap-2 sm:grid-cols-[230px_1fr_72px]">
                    <span className="truncate text-sm font-bold text-ink-900/60">{g.icon} {g.title}</span>
                    <div className="h-3 overflow-hidden rounded-full bg-ink-900/10">
                      <div className="h-full rounded-full bg-gradient-to-r from-ink-800 to-volt-400 transition-all" style={{ width: `${weekMin ? (m / weekMin) * 100 : 0}%` }} />
                    </div>
                    <span className="text-sm font-bold text-ember-500 sm:text-right">{fmtHours(m, lang)}</span>
                  </div>
                );
              })}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-ink-900/10 pt-5">
              <span className="font-display text-sm font-bold tracking-widest text-ink-900">💾 {t(lang, "backup")}</span>
              <button onClick={exportBackup} className="ghost-btn rounded-full px-5 py-2.5 text-sm font-bold">{t(lang, "download")} JSON</button>
              <label className="ghost-btn cursor-pointer rounded-full px-5 py-2.5 text-sm font-bold">
                {t(lang, "restore")} JSON
                <input type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files[0] && importBackup(e.target.files[0])} />
              </label>
              <Link href="/report" className="ghost-btn rounded-full px-5 py-2.5 text-sm font-bold">🧾 {t(lang, "monthlyReport")}</Link>
              <Link href="/settings" className="ghost-btn rounded-full px-5 py-2.5 text-sm font-bold">🔗 {t(lang, "shareProgress")}</Link>
              <span className="text-xs font-semibold text-ink-900/50">{t(lang, "shareInSettings")}</span>
            </div>
          </section>

          </div>
          <div className={tab === "more" ? "" : "hidden"}>
          {active?.ielts && <div className="mt-5"><IeltsPanel goal={active} lang={lang} onChange={updateGoal} /></div>}
          </div>
        </main>
      </div>

      {focusOpen && active && (
        <FocusTimer lang={lang}
          taskTitle={(active.blocks || []).find((b) => b.id === timerTaskId)?.title || active.title}
          timerSeconds={timerSeconds} timerPlanned={timerPlanned} timerRunning={timerRunning}
          timerDoneMsg={timerDoneMsg} onToggle={toggleTimer} onEnd={endTimer}
          onClose={() => setFocusOpen(false)} />
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm" onClick={() => setIsOpen(false)}>
          <div className="glass-panel w-full max-w-2xl rounded-3xl p-6 sm:p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3">
              <h3 className="font-display text-2xl font-bold text-ink-900">{t(lang, "newGoal")}</h3>
              <button onClick={() => setIsOpen(false)} aria-label="Close" className="ml-auto grid h-10 w-10 place-items-center rounded-full border border-ink-900/15 bg-cream-50 text-lg font-bold text-ink-900 transition hover:bg-volt-400">×</button>
            </div>
            <p className="font-display mt-5 text-sm font-bold tracking-widest text-ember-500">{t(lang, "template")}</p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {TEMPLATES.map((tpl) => (
                <button key={tpl.key} onClick={() => { setDraft({ ...draft, template: tpl.key }); setDraftBlocks(tpl.blocks()); setCreateError(""); }}
                  className={`rounded-3xl border p-4 text-left transition ${draft.template === tpl.key ? "border-volt-500 bg-volt-400/25 ring-4 ring-volt-400/30" : "border-ink-900/10 bg-ink-900/5 hover:border-ink-900/10"}`}>
                  <span className="text-2xl">{tpl.icon}</span>
                  <span className="font-display ml-2 font-bold text-ink-900">{lang === "bn" ? tpl.titleBn : tpl.titleEn}</span>
                  <p className="mt-1 text-xs leading-relaxed text-ink-900/60">{lang === "bn" ? tpl.descBn : tpl.descEn}</p>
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
            {draft.endDate && <p className="mt-2 text-xs font-bold text-ink-900/60">🏁 {t(lang, "autoPlanHint")}</p>}
            <div className="mt-6 rounded-[1.8rem] border border-volt-500/60 bg-volt-400/15 p-4 sm:p-5">
              <p className="font-display text-sm font-bold tracking-widest text-ink-900">✏️ {t(lang, "dailyTasks")}</p>
              <p className="mt-1 text-sm font-semibold text-ink-900/60">{t(lang, "editTasksHint")}</p>
              <div className="mt-4">
                <TaskEditor blocks={draftBlocks} onChange={(next) => { setDraftBlocks(next); setCreateError(""); }} lang={lang} />
              </div>
            </div>
            {createError && (
              <p className="mt-4 rounded-2xl border border-red-300 bg-red-500/10 px-4 py-2.5 text-sm font-bold text-red-700">{createError}</p>
            )}
            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <button onClick={() => setIsOpen(false)} className="ghost-btn rounded-full px-6 py-3 font-display text-sm font-bold">{t(lang, "cancel")}</button>
              <button disabled={creating} onClick={createGoal} className="grad-btn rounded-full px-7 py-3 font-display text-sm font-bold disabled:cursor-not-allowed">
                {creating ? t(lang, "creating") : `${t(lang, "create")} →`}
              </button>
            </div>
          </div>
        </div>
      )}

      {editOpen && editDraft && active && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm" onClick={() => setEditOpen(false)}>
          <div className="glass-panel w-full max-w-2xl rounded-3xl p-6 sm:p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3">
              <h3 className="font-display text-2xl font-bold text-ink-900">✏️ {t(lang, "editGoal")}</h3>
              <button onClick={() => setEditOpen(false)} aria-label="Close" className="ml-auto grid h-10 w-10 place-items-center rounded-full border border-ink-900/15 bg-cream-50 text-lg font-bold text-ink-900 transition hover:bg-volt-400">×</button>
            </div>
            <div className="mt-5 w-full">
              <label htmlFor="edit-title" className="field-label">{t(lang, "title")}</label>
              <input id="edit-title" type="text" placeholder={t(lang, "goalTitlePh")} value={editDraft.title}
                onChange={(ev) => setEditDraft({ ...editDraft, title: ev.target.value })} className="field w-full" />
            </div>
            <div className="mt-4 w-full">
              <label htmlFor="edit-description" className="field-label">{t(lang, "description")}</label>
              <textarea id="edit-description" placeholder={t(lang, "descriptionPh")} value={editDraft.description}
                onChange={(ev) => setEditDraft({ ...editDraft, description: ev.target.value })} className="field w-full" />
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="field-label">{t(lang, "icon")}</p>
                <div className="flex flex-wrap gap-1.5">
                  {ICON_CHOICES.map((icon) => (
                    <button key={icon} type="button" aria-pressed={editDraft.icon === icon} onClick={() => setEditDraft({ ...editDraft, icon })}
                      className={`grid h-11 w-11 place-items-center rounded-2xl border text-xl transition ${editDraft.icon === icon ? "border-volt-500 bg-volt-400 shadow-glow" : "border-ink-900/10 bg-ink-900/5 hover:bg-volt-400/40"}`}>
                      {icon}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="field-label">{t(lang, "color")}</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {COLOR_CHOICES.map((color) => (
                    <button key={color} type="button" aria-label={color} aria-pressed={editDraft.color === color}
                      onClick={() => setEditDraft({ ...editDraft, color })}
                      className={`h-11 w-11 rounded-2xl border-2 transition ${editDraft.color === color ? "border-ink-900 scale-105" : "border-ink-900/10"}`}
                      style={{ backgroundColor: color }} />
                  ))}
                  <input type="color" aria-label={t(lang, "color")} value={editDraft.color}
                    onChange={(ev) => setEditDraft({ ...editDraft, color: ev.target.value })}
                    className="h-11 w-11 cursor-pointer rounded-2xl border border-ink-900/10 bg-cream-50 p-1" />
                </div>
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="w-full">
                <label htmlFor="edit-start" className="field-label">{t(lang, "startDate")}</label>
                <input id="edit-start" type="date" value={editDraft.startDate} onChange={(ev) => setEditDraft({ ...editDraft, startDate: ev.target.value })} className="field w-full" />
              </div>
              <div className="w-full">
                <label htmlFor="edit-end" className="field-label">{t(lang, "endDate")}</label>
                <input id="edit-end" type="date" value={editDraft.endDate} onChange={(ev) => setEditDraft({ ...editDraft, endDate: ev.target.value })} className="field w-full" />
              </div>
            </div>
            <div className="mt-5 rounded-[1.8rem] border border-volt-500/60 bg-volt-400/15 p-4">
              <button disabled={!editDraft.endDate}
                onClick={() => setEditDraft({ ...editDraft, milestones: autoPlanMilestones(active.category, editDraft.startDate || today, editDraft.endDate, lang) })}
                className="grad-btn rounded-full px-6 py-3 font-display text-sm font-bold disabled:cursor-not-allowed">
                🏁 {t(lang, "autoPlan")}
              </button>
              <p className="mt-2 text-xs font-bold text-ink-900/60">{t(lang, "autoPlanHint")}</p>
              {editDraft.milestones && (
                <ul className="mt-3 grid gap-1.5 text-sm font-semibold text-ink-900/70">
                  {editDraft.milestones.map((m) => <li key={m.id}>• {m.title} · {fmtDate(m.date, lang)}</li>)}
                </ul>
              )}
            </div>
            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <button onClick={() => setEditOpen(false)} className="ghost-btn rounded-full px-6 py-3 font-display text-sm font-bold">{t(lang, "cancel")}</button>
              <button onClick={saveEditGoal} className="grad-btn rounded-full px-7 py-3 font-display text-sm font-bold">{t(lang, "saveTasks")} →</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
