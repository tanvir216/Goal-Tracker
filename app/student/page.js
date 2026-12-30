"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import TopBar from "@/components/TopBar";
import { useLang } from "@/components/Providers";
import { fetchMe, peekMe } from "@/lib/session";
import { dateStr, bnDigits, fmtDate, daysLeft } from "@/lib/stats";
import { uid } from "@/lib/templates";
import { firstRevision, nextRevision, daysUntil, EMPTY_STUDENT } from "@/lib/student";

const EMPTY = EMPTY_STUDENT;
const DAYS_BN = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
const DAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const card = "rounded-2xl border border-[#D9D8D1] bg-[#FCF6EF] p-4 sm:p-5";
const input = "field !h-11 !rounded-xl !text-sm";
const btn = "rounded-xl bg-[#256B52] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#2E7D5F] disabled:opacity-50";
const ghost = "rounded-xl border border-[#D9D8D1] bg-white px-3 py-2 text-xs font-bold text-[#256B52]";

export default function StudentPage() {
  const router = useRouter();
  const { lang } = useLang();
  const bn = lang === "bn";
  const [user, setUser] = useState(() => peekMe());
  const [data, setData] = useState(EMPTY);
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [tab, setTab] = useState("notes");
  const today = dateStr();
  const saveTimer = useRef(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const me = await fetchMe();
      if (!me) { router.push("/login"); return; }
      setUser(me);
      const [sRes, gRes] = await Promise.all([
        fetch("/api/student", { cache: "no-store" }),
        fetch("/api/goals", { cache: "no-store" }),
      ]);
      if (sRes.status === 401) { router.push("/login"); return; }
      if (!sRes.ok) throw new Error("student");
      const s = await sRes.json();
      setData({ ...EMPTY, ...(s.student || {}) });
      if (gRes.ok) { const g = await gRes.json(); setGoals(Array.isArray(g.goals) ? g.goals : []); }
    } catch { setError(bn ? "তথ্য আসেনি। আবার চেষ্টা করুন।" : "Could not load. Please try again."); }
    finally { setLoading(false); }
  }, [bn, router]);

  useEffect(() => { load(); }, [load]);

  const save = useCallback((next) => {
    setData(next); setSaved(bn ? "সংরক্ষণ হচ্ছে…" : "Saving…");
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        const res = await fetch("/api/student", {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ student: next }),
        });
        if (!res.ok) throw new Error("save");
        const out = await res.json();
        if (out.student) setData({ ...EMPTY, ...out.student });
        setSaved(bn ? "সংরক্ষিত ✓" : "Saved ✓");
      } catch { setSaved(bn ? "সংরক্ষণ হয়নি, আবার চেষ্টা করুন" : "Save failed, try again"); }
    }, 500);
  }, [bn]);

  const patch = (key, list) => save({ ...data, [key]: list });

  // ---- Notes ----
  const [noteSearch, setNoteSearch] = useState("");
  const [noteSubject, setNoteSubject] = useState("");
  const [editingNote, setEditingNote] = useState(null);
  const subjects = useMemo(() => [...new Set([
    ...data.notes.map((n) => n.subject), ...data.classes.map((c) => c.subject),
    ...data.assignments.map((a) => a.subject), ...data.flashcards.map((f) => f.subject),
  ].filter(Boolean))], [data]);
  const shownNotes = data.notes
    .filter((n) => (!noteSubject || n.subject === noteSubject)
      && (`${n.title} ${n.body} ${n.subject}`.toLowerCase().includes(noteSearch.toLowerCase())))
    .sort((a, b) => (b.pinned - a.pinned) || (b.updatedAt - a.updatedAt));

  function saveNote(ev) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    const note = {
      id: editingNote?.id || uid(), title: String(f.get("title") || "").trim() || (bn ? "নোট" : "Note"),
      body: String(f.get("body") || ""), subject: String(f.get("subject") || "").trim(),
      goalId: String(f.get("goalId") || ""), pinned: editingNote?.pinned || false, updatedAt: Date.now(),
    };
    patch("notes", editingNote ? data.notes.map((n) => (n.id === note.id ? note : n)) : [note, ...data.notes]);
    setEditingNote(null); ev.currentTarget.reset();
  }

  // ---- Routine ----
  const [editingClass, setEditingClass] = useState(null);
  function saveClass(ev) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    const cls = {
      id: editingClass?.id || uid(), subject: String(f.get("subject") || "").trim(),
      day: Number(f.get("day")), start: String(f.get("start") || ""), end: String(f.get("end") || ""),
      room: String(f.get("room") || "").trim(), teacher: String(f.get("teacher") || "").trim(),
    };
    if (!cls.subject) return;
    patch("classes", editingClass ? data.classes.map((c) => (c.id === cls.id ? cls : c)) : [...data.classes, cls]);
    setEditingClass(null); ev.currentTarget.reset();
  }

  // ---- Assignments ----
  function addAssignment(ev) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    const title = String(f.get("title") || "").trim(); if (!title) return;
    patch("assignments", [...data.assignments, {
      id: uid(), title, subject: String(f.get("subject") || "").trim(),
      course: String(f.get("course") || "").trim(),
      due: String(f.get("due") || ""), done: false, status: "pending",
      priority: String(f.get("priority") || "normal"),
      link: String(f.get("link") || "").trim(), archived: false,
    }]);
    ev.currentTarget.reset();
  }

  // ---- Revisions ----
  function addRevision(ev) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    const topic = String(f.get("topic") || "").trim(); if (!topic) return;
    patch("revisions", [...data.revisions, firstRevision(topic, String(f.get("subject") || "").trim(), today, uid())]);
    ev.currentTarget.reset();
  }

  // ---- Flashcards ----
  const [cardSubject, setCardSubject] = useState("");
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const shownCards = data.flashcards.filter((f) => !cardSubject || f.subject === cardSubject);
  const currentCard = shownCards.length ? shownCards[cardIdx % shownCards.length] : null;
  function addCard(ev) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    const question = String(f.get("question") || "").trim();
    const answer = String(f.get("answer") || "").trim();
    if (!question || !answer) return;
    patch("flashcards", [...data.flashcards, {
      id: uid(), subject: String(f.get("subject") || "").trim(), question, answer, known: false,
    }]);
    ev.currentTarget.reset();
  }
  function markCard(known) {
    if (!currentCard) return;
    patch("flashcards", data.flashcards.map((f) => (f.id === currentCard.id ? { ...f, known } : f)));
    setFlipped(false); setCardIdx((i) => i + 1);
  }

  // ---- AI chat ----
  const [chat, setChat] = useState([]);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiOff, setAiOff] = useState(false);
  async function askAi(prompt) {
    const text = String(prompt || "").trim(); if (!text || aiBusy) return;
    setChat((c) => [...c, { role: "user", text }]); setAiBusy(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, lang, history: chat.slice(-6) }),
      });
      const out = await res.json().catch(() => ({}));
      if (out.code === "ai_not_configured") { setAiOff(true); }
      setChat((c) => [...c, { role: "ai", text: out.reply || out.error || (bn ? "উত্তর আসেনি, আবার চেষ্টা করুন।" : "No reply, please try again.") }]);
    } catch {
      setChat((c) => [...c, { role: "ai", text: bn ? "যোগাযোগ হয়নি, আবার চেষ্টা করুন।" : "Could not connect, please try again." }]);
    } finally { setAiBusy(false); }
  }
  const latestNote = shownNotes[0] || data.notes[0];
  const quickPrompts = [
    { label: bn ? "পড়া বুঝিয়ে দাও" : "Explain a topic", prompt: bn ? "আমাকে সহজ বাংলায় একটা বিষয় বুঝিয়ে দাও। প্রথমে জিজ্ঞেস করো কোন বিষয়।" : "Explain a study topic to me simply. First ask which topic." },
    { label: bn ? "Note-এর summary" : "Summarize my note", prompt: latestNote ? `${bn ? "এই note-এর ছোট summary দাও" : "Summarize this note briefly"}: ${latestNote.title}\n${latestNote.body.slice(0, 3000)}` : (bn ? "আমার note নেই, summary কিভাবে করব বলো" : "I have no note yet, tell me how summaries work") },
    { label: bn ? "Flashcard বানাও" : "Make flashcards", prompt: latestNote ? `${bn ? "এই note থেকে ৫টা flashcard (প্রশ্ন/উত্তর) বানাও" : "Make 5 flashcards (question/answer) from this note"}: ${latestNote.title}\n${latestNote.body.slice(0, 3000)}` : (bn ? "IELTS vocabulary থেকে ৫টা flashcard বানাও" : "Make 5 IELTS vocabulary flashcards") },
    { label: bn ? "Study plan সাজাও" : "Make a study plan", prompt: bn ? "আমার জন্য আজকের ৪ ঘণ্টার study plan সাজিয়ে দাও, IELTS-এর চার module ধরে।" : "Make a 4-hour study plan for today covering the four IELTS modules." },
  ];

  const tabs = [
    ["notes", bn ? "📝 Notes" : "📝 Notes"],
    ["routine", bn ? "🗓️ Class Routine" : "🗓️ Class Routine"],
    ["assignments", bn ? "⏰ Assignment" : "⏰ Assignments"],
    ["revision", bn ? "🔁 Revision" : "🔁 Revision"],
    ["flashcards", bn ? "🃏 Flashcard" : "🃏 Flashcards"],
    ["exam", bn ? "🎓 Exam ও Syllabus" : "🎓 Exam & Syllabus"],
    ["ai", bn ? "🤖 AI Study Chat" : "🤖 AI Study Chat"],
  ];
  const dueAssignments = data.assignments.filter((a) => !a.done && !a.archived).sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
  const dueRevisions = data.revisions.filter((r) => !r.done && r.due && r.due <= today);

  return (
    <div className="min-h-screen">
      <TopBar user={user} />
      <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-4 sm:px-6 lg:pb-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-[#101412]">{bn ? "Student" : "Student"}</h1>
            <p className="mt-1 text-sm font-semibold text-[#686D68]">
              {bn ? "Notes, routine, assignment, revision আর flashcard, সব এক জায়গায়।" : "Notes, routine, assignments, revision and flashcards in one place."}
            </p>
          </div>
          {saved && <p className="text-xs font-bold text-[#256B52]" role="status">{saved}</p>}
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={bn ? "Student অংশ" : "Student sections"}>
          {tabs.map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
              className={`shrink-0 rounded-full px-4 py-2.5 text-sm font-bold transition ${tab === key ? "bg-[#DDF491] text-[#256B52]" : "border border-[#D9D8D1] bg-white text-[#101412]/70"}`}>
              {label}
              {key === "revision" && dueRevisions.length > 0 && <span className="ml-1.5 rounded-full bg-red-600 px-1.5 text-[11px] text-white">{bnDigits(dueRevisions.length, lang)}</span>}
            </button>
          ))}
        </div>

        {loading && <p className="mt-8 text-center text-sm font-bold text-[#256B52]">{bn ? "লোড হচ্ছে…" : "Loading…"}</p>}
        {!loading && error && (
          <section className={`${card} mt-5 text-center`}>
            <p className="text-sm font-bold text-red-700">⚠️ {error}</p>
            <button type="button" onClick={load} className={`${btn} mt-4`}>{bn ? "আবার চেষ্টা করুন" : "Try again"}</button>
          </section>
        )}

        {!loading && !error && tab === "notes" && (
          <section className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
            <form onSubmit={saveNote} className={card} key={editingNote?.id || "new-note"}>
              <h2 className="font-display text-lg font-extrabold text-[#101412]">{editingNote ? (bn ? "Note বদলান" : "Edit note") : (bn ? "নতুন Note" : "New note")}</h2>
              <div className="mt-3 grid gap-2.5">
                <input name="title" required defaultValue={editingNote?.title || ""} placeholder={bn ? "শিরোনাম" : "Title"} aria-label={bn ? "শিরোনাম" : "Title"} className={input} />
                <div className="grid grid-cols-2 gap-2.5">
                  <input name="subject" defaultValue={editingNote?.subject || ""} placeholder={bn ? "বিষয় (যেমন IELTS)" : "Subject (e.g. IELTS)"} aria-label={bn ? "বিষয়" : "Subject"} className={input} list="student-subjects" />
                  <select name="goalId" defaultValue={editingNote?.goalId || ""} aria-label={bn ? "Goal-এর সাথে link" : "Link to goal"} className={input}>
                    <option value="">{bn ? "Goal link নেই" : "No goal link"}</option>
                    {goals.map((g) => <option key={g._id} value={g._id}>{g.icon} {g.title}</option>)}
                  </select>
                </div>
                <textarea name="body" rows={7} defaultValue={editingNote?.body || ""} placeholder={bn ? "এখানে note লিখুন…" : "Write your note here…"} aria-label="Note" className="field !rounded-xl !text-sm" />
                <div className="flex gap-2">
                  <button type="submit" className={btn}>{bn ? "সংরক্ষণ করুন" : "Save note"}</button>
                  {editingNote && <button type="button" onClick={() => setEditingNote(null)} className={ghost}>{bn ? "বাতিল" : "Cancel"}</button>}
                </div>
              </div>
            </form>
            <div>
              <div className="flex flex-wrap gap-2">
                <input value={noteSearch} onChange={(e) => setNoteSearch(e.target.value)} placeholder={bn ? "Note খুঁজুন…" : "Search notes…"} aria-label={bn ? "Note খুঁজুন" : "Search notes"} className={`${input} min-w-40 flex-1`} />
                <select value={noteSubject} onChange={(e) => setNoteSubject(e.target.value)} aria-label={bn ? "বিষয় অনুযায়ী" : "Filter by subject"} className={`${input} w-auto`}>
                  <option value="">{bn ? "সব বিষয়" : "All subjects"}</option>
                  {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="mt-3 grid gap-3">
                {shownNotes.map((n) => (
                  <article key={n.id} className={card}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-[15px] font-extrabold text-[#101412]">{n.pinned ? "📌 " : ""}{n.title}</h3>
                        <p className="text-xs font-bold text-[#686D68]">
                          {n.subject}{n.goalId && goals.find((g) => g._id === n.goalId) ? ` · 🎯 ${goals.find((g) => g._id === n.goalId).title}` : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-1.5">
                        <button type="button" aria-label={bn ? "Pin করুন" : "Pin"} onClick={() => patch("notes", data.notes.map((x) => (x.id === n.id ? { ...x, pinned: !x.pinned } : x)))} className={ghost}>📌</button>
                        <button type="button" onClick={() => setEditingNote(n)} className={ghost}>{bn ? "বদলান" : "Edit"}</button>
                        <button type="button" onClick={() => { if (window.confirm(bn ? "এই note মুছবেন?" : "Delete this note?")) patch("notes", data.notes.filter((x) => x.id !== n.id)); }} className={`${ghost} !text-red-700`}>{bn ? "মুছুন" : "Delete"}</button>
                      </div>
                    </div>
                    {n.body && <p className="mt-2 whitespace-pre-wrap text-sm font-medium leading-relaxed text-[#101412]/85">{n.body}</p>}
                  </article>
                ))}
                {!shownNotes.length && <p className={`${card} text-sm font-semibold text-[#686D68]`}>{bn ? "এখনো note নেই। বামে প্রথম note লিখুন।" : "No notes yet. Write your first note."}</p>}
              </div>
            </div>
          </section>
        )}

        {!loading && !error && tab === "routine" && (
          <section className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
            <form onSubmit={saveClass} className={card} key={editingClass?.id || "new-class"}>
              <h2 className="font-display text-lg font-extrabold text-[#101412]">{editingClass ? (bn ? "Class বদলান" : "Edit class") : (bn ? "Class যোগ করুন" : "Add class")}</h2>
              <div className="mt-3 grid gap-2.5">
                <input name="subject" required defaultValue={editingClass?.subject || ""} placeholder={bn ? "বিষয়" : "Subject"} aria-label={bn ? "বিষয়" : "Subject"} className={input} list="student-subjects" />
                <select name="day" defaultValue={editingClass?.day ?? new Date().getDay()} aria-label={bn ? "দিন" : "Day"} className={input}>
                  {(bn ? DAYS_BN : DAYS_EN).map((d, i) => <option key={d} value={i}>{d}</option>)}
                </select>
                <div className="grid grid-cols-2 gap-2.5">
                  <input name="start" type="time" defaultValue={editingClass?.start || ""} aria-label={bn ? "শুরুর সময়" : "Start time"} className={input} />
                  <input name="end" type="time" defaultValue={editingClass?.end || ""} aria-label={bn ? "শেষের সময়" : "End time"} className={input} />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <input name="room" defaultValue={editingClass?.room || ""} placeholder={bn ? "রুম" : "Room"} aria-label={bn ? "রুম" : "Room"} className={input} />
                  <input name="teacher" defaultValue={editingClass?.teacher || ""} placeholder={bn ? "শিক্ষক" : "Teacher"} aria-label={bn ? "শিক্ষক" : "Teacher"} className={input} />
                </div>
                <div className="flex gap-2">
                  <button type="submit" className={btn}>{bn ? "সংরক্ষণ করুন" : "Save class"}</button>
                  {editingClass && <button type="button" onClick={() => setEditingClass(null)} className={ghost}>{bn ? "বাতিল" : "Cancel"}</button>}
                </div>
              </div>
            </form>
            <div className="grid gap-3">
              {(bn ? DAYS_BN : DAYS_EN).map((dayName, day) => {
                const dayClasses = data.classes.filter((c) => c.day === day).sort((a, b) => (a.start || "").localeCompare(b.start || ""));
                if (!dayClasses.length) return null;
                return (
                  <div key={dayName} className={card}>
                    <h3 className="font-display text-[15px] font-extrabold text-[#101412]">
                      {dayName}{day === new Date().getDay() && <span className="ml-2 rounded-full bg-[#DDF491] px-2 py-0.5 text-[11px] font-bold text-[#256B52]">{bn ? "আজ" : "Today"}</span>}
                    </h3>
                    <div className="mt-2 grid gap-2">
                      {dayClasses.map((c) => (
                        <div key={c.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-[#D9D8D1] bg-white px-3 py-2.5">
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-bold text-[#101412]">{c.subject}</span>
                            <span className="block text-xs font-semibold text-[#686D68]">{[c.start && `${c.start}${c.end ? `–${c.end}` : ""}`, c.room, c.teacher].filter(Boolean).join(" · ")}</span>
                          </span>
                          <button type="button" onClick={() => setEditingClass(c)} className={ghost}>{bn ? "বদলান" : "Edit"}</button>
                          <button type="button" onClick={() => patch("classes", data.classes.filter((x) => x.id !== c.id))} className={`${ghost} !text-red-700`}>{bn ? "মুছুন" : "Delete"}</button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
              {!data.classes.length && <p className={`${card} text-sm font-semibold text-[#686D68]`}>{bn ? "এখনো class নেই। বামে যোগ করুন।" : "No classes yet. Add one."}</p>}
            </div>
          </section>
        )}

        {!loading && !error && tab === "assignments" && (
          <section className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
            <form onSubmit={addAssignment} className={card}>
              <h2 className="font-display text-lg font-extrabold text-[#101412]">{bn ? "Assignment যোগ করুন" : "Add assignment"}</h2>
              <div className="mt-3 grid gap-2.5">
                <input name="title" required placeholder={bn ? "নাম" : "Title"} aria-label={bn ? "নাম" : "Title"} className={input} />
                <input name="subject" placeholder={bn ? "বিষয়" : "Subject"} aria-label={bn ? "বিষয়" : "Subject"} className={input} list="student-subjects" />
                <input name="course" placeholder={bn ? "Course (নাম/code)" : "Course (name/code)"} aria-label="Course" className={input} />
                <input name="due" type="date" aria-label={bn ? "জমা দেওয়ার তারিখ" : "Due date"} className={input} />
                <select name="priority" aria-label={bn ? "গুরুত্ব" : "Priority"} className={input}>
                  <option value="normal">{bn ? "সাধারণ গুরুত্ব" : "Normal priority"}</option>
                  <option value="high">{bn ? "বেশি গুরুত্ব 🔴" : "High priority 🔴"}</option>
                  <option value="low">{bn ? "কম গুরুত্ব" : "Low priority"}</option>
                </select>
                <input name="link" type="url" placeholder={bn ? "জমার link (https://…)" : "Submission link (https://…)"} aria-label="Submission link" className={input} />
                <button type="submit" className={btn}>{bn ? "যোগ করুন" : "Add"}</button>
              </div>
            </form>
            <div className="grid gap-2.5">
              {[...dueAssignments, ...data.assignments.filter((a) => a.done && !a.archived)].map((a) => {
                const left = daysUntil(a.due, today);
                const urgent = !a.done && left !== null && left <= 2;
                return (
                  <div key={a.id} className={`flex flex-wrap items-center gap-2.5 rounded-2xl border p-3.5 ${urgent ? "border-red-300 bg-red-50" : "border-[#D9D8D1] bg-[#FCF6EF]"}`}>
                    <button type="button" aria-pressed={a.done} aria-label={bn ? "হয়ে গেছে" : "Mark done"}
                      onClick={() => patch("assignments", data.assignments.map((x) => (x.id === a.id ? { ...x, done: !x.done, status: !x.done ? "done" : "pending" } : x)))}
                      className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border-2 text-sm font-bold ${a.done ? "border-[#256B52] bg-[#256B52] text-[#DDF491]" : "border-[#256B52]/30 text-transparent"}`}>✓</button>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-sm font-bold ${a.done ? "text-[#686D68] line-through" : "text-[#101412]"}`}>{a.title}</span>
                      <span className={`block text-xs font-bold ${urgent ? "text-red-700" : "text-[#686D68]"}`}>
                        {[a.subject, a.course, a.priority === "high" ? "🔴" : "", a.status === "in-progress" ? (bn ? "চলছে" : "In progress") : "", a.due && fmtDate(a.due, lang),
                          !a.done && left !== null && (left < 0 ? (bn ? `${bnDigits(-left, lang)} দিন দেরি!` : `${-left} days late!`)
                            : left === 0 ? (bn ? "আজই জমা!" : "Due today!")
                            : bn ? `${bnDigits(left, lang)} দিন বাকি` : `${left} days left`)].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    {a.link && <a href={a.link} target="_blank" rel="noreferrer" className={ghost}>{bn ? "Link ↗" : "Link ↗"}</a>}
                    {!a.done && (
                      <button type="button" className={ghost}
                        onClick={() => patch("assignments", data.assignments.map((x) => (x.id === a.id ? { ...x, status: x.status === "in-progress" ? "pending" : "in-progress" } : x)))}>
                        {a.status === "in-progress" ? (bn ? "বাকি" : "Pending") : (bn ? "শুরু করেছি" : "Start")}
                      </button>
                    )}
                    <button type="button" className={ghost}
                      onClick={() => patch("assignments", data.assignments.map((x) => (x.id === a.id ? { ...x, archived: true } : x)))}>
                      {bn ? "Archive" : "Archive"}
                    </button>
                    <button type="button" onClick={() => patch("assignments", data.assignments.filter((x) => x.id !== a.id))} className={`${ghost} !text-red-700`}>{bn ? "মুছুন" : "Delete"}</button>
                  </div>
                );
              })}
              {data.assignments.some((a) => a.archived) && (
                <div className="grid gap-2">
                  <p className="text-xs font-bold text-[#686D68]">{bn ? "Archive করা" : "Archived"} ({bnDigits(data.assignments.filter((a) => a.archived).length, lang)})</p>
                  {data.assignments.filter((a) => a.archived).map((a) => (
                    <div key={a.id} className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#D9D8D1] bg-white p-3 opacity-75">
                      <span className="min-w-0 flex-1 truncate text-sm font-bold text-[#101412]">{a.title}</span>
                      <button type="button" className={ghost} onClick={() => patch("assignments", data.assignments.map((x) => (x.id === a.id ? { ...x, archived: false } : x)))}>{bn ? "ফেরত আনুন" : "Restore"}</button>
                      <button type="button" onClick={() => patch("assignments", data.assignments.filter((x) => x.id !== a.id))} className={`${ghost} !text-red-700`}>{bn ? "মুছুন" : "Delete"}</button>
                    </div>
                  ))}
                </div>
              )}
              {!data.assignments.length && <p className={`${card} text-sm font-semibold text-[#686D68]`}>{bn ? "এখনো assignment নেই।" : "No assignments yet."}</p>}
            </div>
          </section>
        )}

        {!loading && !error && tab === "revision" && (
          <section className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
            <form onSubmit={addRevision} className={card}>
              <h2 className="font-display text-lg font-extrabold text-[#101412]">{bn ? "পড়া বিষয় যোগ করুন" : "Add a topic you studied"}</h2>
              <p className="mt-1 text-xs font-semibold text-[#686D68]">{bn ? "১, ৩ আর ৭ দিন পর revision-এর কথা মনে করিয়ে দেবে।" : "We will remind you after 1, 3 and 7 days."}</p>
              <div className="mt-3 grid gap-2.5">
                <input name="topic" required placeholder={bn ? "বিষয়/টপিক" : "Topic"} aria-label={bn ? "টপিক" : "Topic"} className={input} />
                <input name="subject" placeholder={bn ? "বিষয়" : "Subject"} aria-label={bn ? "বিষয়" : "Subject"} className={input} list="student-subjects" />
                <button type="submit" className={btn}>{bn ? "যোগ করুন" : "Add"}</button>
              </div>
            </form>
            <div className="grid gap-2.5">
              {data.revisions.filter((r) => !r.done).sort((a, b) => (a.due || "").localeCompare(b.due || "")).map((r) => {
                const dueNow = r.due && r.due <= today;
                return (
                  <div key={r.id} className={`flex flex-wrap items-center gap-2.5 rounded-2xl border p-3.5 ${dueNow ? "border-[#DDF491] bg-[#E9F4C4]" : "border-[#D9D8D1] bg-[#FCF6EF]"}`}>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-[#101412]">{r.topic}</span>
                      <span className="block text-xs font-bold text-[#686D68]">
                        {[r.subject, bn ? `ধাপ ${bnDigits(r.stage, lang)}/৩` : `Step ${r.stage}/3`,
                          dueNow ? (bn ? "আজ revision করুন" : "Revise today") : r.due && `${bn ? "পরের revision" : "Next"} ${fmtDate(r.due, lang)}`].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <button type="button" onClick={() => patch("revisions", data.revisions.map((x) => (x.id === r.id ? nextRevision(x, today) : x)))} className={btn}>{bn ? "Revision হয়েছে ✓" : "Revised ✓"}</button>
                    <button type="button" onClick={() => patch("revisions", data.revisions.filter((x) => x.id !== r.id))} className={`${ghost} !text-red-700`}>{bn ? "মুছুন" : "Delete"}</button>
                  </div>
                );
              })}
              {data.revisions.some((r) => r.done) && (
                <p className="text-xs font-bold text-[#686D68]">🏆 {bn ? `শেষ হয়েছে: ${bnDigits(data.revisions.filter((r) => r.done).length, lang)}টা` : `Finished: ${data.revisions.filter((r) => r.done).length}`}</p>
              )}
              {!data.revisions.length && <p className={`${card} text-sm font-semibold text-[#686D68]`}>{bn ? "এখনো revision নেই। আজ যা পড়লেন যোগ করুন।" : "No revisions yet. Add what you studied today."}</p>}
            </div>
          </section>
        )}

        {!loading && !error && tab === "flashcards" && (
          <section className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
            <form onSubmit={addCard} className={card}>
              <h2 className="font-display text-lg font-extrabold text-[#101412]">{bn ? "Flashcard যোগ করুন" : "Add flashcard"}</h2>
              <div className="mt-3 grid gap-2.5">
                <input name="subject" placeholder={bn ? "বিষয়" : "Subject"} aria-label={bn ? "বিষয়" : "Subject"} className={input} list="student-subjects" />
                <textarea name="question" required rows={2} placeholder={bn ? "প্রশ্ন" : "Question"} aria-label={bn ? "প্রশ্ন" : "Question"} className="field !rounded-xl !text-sm" />
                <textarea name="answer" required rows={2} placeholder={bn ? "উত্তর" : "Answer"} aria-label={bn ? "উত্তর" : "Answer"} className="field !rounded-xl !text-sm" />
                <button type="submit" className={btn}>{bn ? "যোগ করুন" : "Add card"}</button>
              </div>
            </form>
            <div>
              <select value={cardSubject} onChange={(e) => { setCardSubject(e.target.value); setCardIdx(0); setFlipped(false); }} aria-label={bn ? "বিষয় অনুযায়ী" : "Filter by subject"} className={`${input} w-auto`}>
                <option value="">{bn ? "সব বিষয়" : "All subjects"}</option>
                {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              {currentCard ? (
                <div className="mt-3">
                  <button type="button" onClick={() => setFlipped((v) => !v)} aria-label={bn ? "Card উল্টান" : "Flip card"}
                    className="grid min-h-48 w-full place-items-center rounded-3xl bg-[#256B52] p-6 text-center text-white">
                    <span>
                      <span className="block text-[11px] font-bold uppercase tracking-widest text-[#DDF491]">{flipped ? (bn ? "উত্তর" : "Answer") : (bn ? "প্রশ্ন" : "Question")}{currentCard.subject ? ` · ${currentCard.subject}` : ""}</span>
                      <span className="mt-2 block font-display text-xl font-extrabold leading-snug">{flipped ? currentCard.answer : currentCard.question}</span>
                      <span className="mt-3 block text-xs font-semibold text-white/70">{bn ? "উল্টাতে চাপ দিন" : "Tap to flip"}</span>
                    </span>
                  </button>
                  <p className="mt-2 text-center text-xs font-bold text-[#686D68]">
                    {bnDigits((cardIdx % shownCards.length) + 1, lang)}/{bnDigits(shownCards.length, lang)} · {bn ? `জানা আছে ${bnDigits(shownCards.filter((f) => f.known).length, lang)}টা` : `Known ${shownCards.filter((f) => f.known).length}`}
                  </p>
                  <div className="mt-3 flex justify-center gap-2">
                    <button type="button" onClick={() => markCard(false)} className="rounded-xl border border-red-300 bg-red-50 px-5 py-3 text-sm font-bold text-red-700">{bn ? "জানি না" : "Don't know"}</button>
                    <button type="button" onClick={() => markCard(true)} className={btn}>{bn ? "জানি ✓" : "I know ✓"}</button>
                    <button type="button" onClick={() => { if (window.confirm(bn ? "এই card মুছবেন?" : "Delete this card?")) patch("flashcards", data.flashcards.filter((f) => f.id !== currentCard.id)); }} className={ghost}>{bn ? "মুছুন" : "Delete"}</button>
                  </div>
                </div>
              ) : <p className={`${card} mt-3 text-sm font-semibold text-[#686D68]`}>{bn ? "এখনো flashcard নেই। বামে যোগ করুন।" : "No flashcards yet. Add one."}</p>}
            </div>
          </section>
        )}

        {!loading && !error && tab === "exam" && (
          <section className="mt-4 grid gap-3 sm:grid-cols-2">
            {goals.filter((g) => !g.archived).map((g) => {
              const left = daysLeft(g);
              const topics = Array.isArray(g.topics) ? g.topics : [];
              const doneTopics = topics.filter((x) => x.done).length;
              return (
                <article key={g._id} className={card}>
                  <h3 className="font-display text-[15px] font-extrabold text-[#101412]">{g.icon} {g.title}</h3>
                  <p className="mt-1 text-sm font-bold text-[#256B52]">
                    {left === null || left === undefined ? (bn ? "পরীক্ষার তারিখ নেই" : "No exam date")
                      : left >= 0 ? (bn ? `পরীক্ষার আর ${bnDigits(left, lang)} দিন` : `${left} days to exam`)
                      : (bn ? "তারিখ পেরিয়ে গেছে" : "Date passed")}
                    {g.endDate ? ` · ${fmtDate(g.endDate, lang)}` : ""}
                  </p>
                  <div className="mt-3">
                    <div className="flex justify-between text-xs font-bold text-[#686D68]">
                      <span>{bn ? "Syllabus" : "Syllabus"}</span>
                      <span>{topics.length ? `${bnDigits(doneTopics, lang)}/${bnDigits(topics.length, lang)}` : (bn ? "টপিক নেই" : "No topics")}</span>
                    </div>
                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[#E3E2DB]">
                      <div className="h-full rounded-full bg-[#256B52]" style={{ width: `${topics.length ? Math.round((doneTopics / topics.length) * 100) : 0}%` }} />
                    </div>
                  </div>
                  <Link href="/dashboard" className={`${ghost} mt-3 inline-block`}>{bn ? "Goal-এ যান →" : "Open goal →"}</Link>
                </article>
              );
            })}
            {!goals.filter((g) => !g.archived).length && (
              <p className={`${card} text-sm font-semibold text-[#686D68]`}>{bn ? "এখনো Goal নেই। Dashboard থেকে বানান।" : "No goals yet. Create one from the dashboard."}</p>
            )}
          </section>
        )}

        {!loading && !error && tab === "ai" && (
          <section className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_1.6fr]">
            <div className={card}>
              <h2 className="font-display text-lg font-extrabold text-[#101412]">🤖 {bn ? "AI Study Chat" : "AI Study Chat"}</h2>
              <p className="mt-1 text-xs font-semibold leading-relaxed text-[#686D68]">
                {bn ? "প্রশ্ন করুন, পড়া বুঝুন, note থেকে summary বা flashcard বানান।" : "Ask questions, understand topics, summarize notes or make flashcards."}
              </p>
              <div className="mt-3 grid gap-2">
                {quickPrompts.map((q) => (
                  <button key={q.label} type="button" disabled={aiBusy} onClick={() => askAi(q.prompt)} className={`${ghost} !py-2.5 text-left disabled:opacity-50`}>{q.label}</button>
                ))}
              </div>
              {aiOff && (
                <p className="mt-3 rounded-xl border border-[#D9D8D1] bg-white p-3 text-xs font-bold leading-relaxed text-[#101412]">
                  {bn ? "AI এখনো চালু হয়নি। Admin-কে AI key বসাতে হবে, তারপর এখানেই কাজ করবে।" : "AI is not switched on yet. The admin needs to set the AI key, then it will work here."}
                </p>
              )}
            </div>
            <div className={card}>
              <div className="grid max-h-[55vh] gap-2.5 overflow-y-auto pr-1" aria-live="polite">
                {!chat.length && <p className="text-sm font-semibold text-[#686D68]">{bn ? "নিচে প্রশ্ন লিখুন, যেমন: \"Present perfect tense সহজ করে বুঝিয়ে দাও\"" : "Ask below, e.g. \"Explain present perfect tense simply\""}</p>}
                {chat.map((m, i) => (
                  <div key={i} className={`max-w-[92%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm font-medium leading-relaxed ${m.role === "user" ? "justify-self-end bg-[#DDF491] text-[#256B52]" : "justify-self-start border border-[#D9D8D1] bg-white text-[#101412]"}`}>
                    {m.text}
                  </div>
                ))}
                {aiBusy && <p className="text-sm font-bold text-[#256B52]">{bn ? "AI ভাবছে…" : "AI is thinking…"}</p>}
              </div>
              <form className="mt-3 flex gap-2" onSubmit={(ev) => {
                ev.preventDefault();
                const f = new FormData(ev.currentTarget);
                askAi(String(f.get("q") || ""));
                ev.currentTarget.reset();
              }}>
                <input name="q" maxLength={2000} placeholder={bn ? "প্রশ্ন লিখুন…" : "Ask a question…"} aria-label={bn ? "প্রশ্ন" : "Question"} className={`${input} flex-1`} />
                <button type="submit" disabled={aiBusy} className={btn}>{bn ? "পাঠান" : "Send"}</button>
              </form>
            </div>
          </section>
        )}
        <datalist id="student-subjects">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
      </main>
    </div>
  );
}
