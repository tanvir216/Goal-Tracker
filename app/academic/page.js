"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import TopBar from "@/components/TopBar";
import { useLang } from "@/components/Providers";
import { fetchMe, peekMe } from "@/lib/session";
import { dateStr, bnDigits, fmtDate } from "@/lib/stats";
import { uid } from "@/lib/templates";
import {
  EMPTY_STUDENT, attendanceInfo, cgpaInfo, financeInfo, studyInfo,
  calendarEvents, buildNotifications, searchAll, VERSITY_TOOLS, daysUntil,
} from "@/lib/student";

const card = "rounded-2xl border border-[#D9D8D1] bg-[#FCF6EF] p-4 sm:p-5";
const input = "field !h-11 !rounded-xl !text-sm";
const btn = "rounded-xl bg-[#256B52] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#2E7D5F] disabled:opacity-50";
const ghost = "rounded-xl border border-[#D9D8D1] bg-white px-3 py-2 text-xs font-bold text-[#256B52]";
const h2 = "font-display text-lg font-extrabold text-[#101412]";
const sub = "text-xs font-bold text-[#686D68]";

function Row({ title, meta, children, danger }) {
  return (
    <div className={`flex flex-wrap items-center gap-2.5 rounded-2xl border p-3.5 ${danger ? "border-red-300 bg-red-50" : "border-[#D9D8D1] bg-white"}`}>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold text-[#101412]">{title}</span>
        {meta && <span className={`block text-xs font-bold ${danger ? "text-red-700" : "text-[#686D68]"}`}>{meta}</span>}
      </span>
      {children}
    </div>
  );
}

function AcademicInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { lang } = useLang();
  const bn = lang === "bn";
  const L = (a, b) => (bn ? a : b);
  const [user, setUser] = useState(() => peekMe());
  const [data, setData] = useState(EMPTY_STUDENT);
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [tab, setTab] = useState(params.get("tab") || "academic");
  const [query, setQuery] = useState(params.get("q") || "");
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
      if (!sRes.ok) throw new Error("load");
      const s = await sRes.json();
      setData({ ...EMPTY_STUDENT, ...(s.student || {}), academicProfile: { ...EMPTY_STUDENT.academicProfile, ...(s.student?.academicProfile || {}) } });
      if (gRes.ok) { const g = await gRes.json(); setGoals(Array.isArray(g.goals) ? g.goals : []); }
    } catch { setError(L("তথ্য আসেনি। আবার চেষ্টা করুন।", "Could not load. Please try again.")); }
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
        if (out.student) setData({ ...EMPTY_STUDENT, ...out.student, academicProfile: { ...EMPTY_STUDENT.academicProfile, ...(out.student.academicProfile || {}) } });
        setSaved(bn ? "সংরক্ষিত ✓" : "Saved ✓");
      } catch { setSaved(bn ? "সংরক্ষণ হয়নি, আবার চেষ্টা করুন" : "Save failed, try again"); }
    }, 500);
  }, [bn]);

  const patch = (key, list) => save({ ...data, [key]: list });
  const addTo = (key, item) => patch(key, [...(data[key] || []), item]);
  const removeFrom = (key, itemId) => patch(key, data[key].filter((x) => x.id !== itemId));
  const profile = data.academicProfile || EMPTY_STUDENT.academicProfile;
  const setProfile = (patchObj) => save({ ...data, academicProfile: { ...profile, ...patchObj } });

  const cgpa = useMemo(() => cgpaInfo(data.semesters), [data.semesters]);
  const month = today.slice(0, 7);
  const fin = useMemo(() => financeInfo(data.finance, month), [data.finance, month]);
  const study = useMemo(() => studyInfo(data.studySessions, today), [data.studySessions, today]);
  const events = useMemo(() => calendarEvents(data, goals), [data, goals]);
  const notifications = useMemo(() => buildNotifications(data, goals, today), [data, goals, today]);
  const unread = notifications.filter((n) => !n.read).length;
  const results = useMemo(() => searchAll(data, goals, query), [data, goals, query]);
  const money = (n) => `৳${bnDigits(Math.round(n).toLocaleString("en-IN"), lang)}`;

  const tabs = [
    ["academic", L("🎓 Academic", "🎓 Academic")],
    ["study", L("📚 Study Planner", "📚 Study Planner")],
    ["career", L("💼 Career", "💼 Career")],
    ["developer", L("💻 Developer", "💻 Developer")],
    ["finance", L("💰 Finance", "💰 Finance")],
    ["calendar", L("🗓️ Calendar", "🗓️ Calendar")],
    ["tools", L("🧰 VersityReport Tools", "🧰 VersityReport Tools")],
    ["notifications", `${L("🔔 Notification", "🔔 Notifications")}${unread ? ` (${bnDigits(unread, lang)})` : ""}`],
  ];

  const formData = (ev) => { ev.preventDefault(); const f = new FormData(ev.currentTarget); const get = (k) => String(f.get(k) || "").trim(); return { f, get, reset: () => ev.currentTarget.reset() }; };

  return (
    <div className="min-h-screen">
      <TopBar user={user} />
      <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-4 sm:px-6 lg:pb-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-[#101412]">{L("Academic ও Life", "Academic & Life")}</h1>
            <p className="mt-1 text-sm font-semibold text-[#686D68]">
              {L("Course, attendance, CGPA, career, finance, সব এক জায়গায়।", "Courses, attendance, CGPA, career and finance in one place.")}
            </p>
          </div>
          {saved && <p className="text-xs font-bold text-[#256B52]" role="status">{saved}</p>}
        </div>

        <div className="mt-4">
          <input value={query} onChange={(e) => setQuery(e.target.value)} type="search"
            placeholder={L("সব খুঁজুন: goal, note, course, assignment, career…", "Search everything: goals, notes, courses, assignments, career…")}
            aria-label={L("সব খুঁজুন", "Search everything")} className={`${input} w-full`} />
          {query.trim() && (
            <div className="mt-2 grid gap-2">
              {results.map((r, i) => (
                <Link key={`${r.kind}-${r.title}-${i}`} href={r.href} className="flex items-center gap-2 rounded-xl border border-[#D9D8D1] bg-white px-3.5 py-2.5 text-sm font-bold text-[#101412]">
                  <span className="rounded-full bg-[#E9F4C4] px-2 py-0.5 text-[11px] font-bold uppercase text-[#256B52]">{r.kind}</span>
                  <span className="truncate">{r.title}</span>
                </Link>
              ))}
              {!results.length && <p className={`${card} text-sm font-semibold text-[#686D68]`}>{L("কিছু পাওয়া যায়নি।", "Nothing found.")}</p>}
            </div>
          )}
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={L("অংশ", "Sections")}>
          {tabs.map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
              className={`shrink-0 rounded-full px-4 py-2.5 text-sm font-bold transition ${tab === key ? "bg-[#DDF491] text-[#256B52]" : "border border-[#D9D8D1] bg-white text-[#101412]/70"}`}>
              {label}
            </button>
          ))}
        </div>

        {loading && <p className="mt-8 text-center text-sm font-bold text-[#256B52]">{L("লোড হচ্ছে…", "Loading…")}</p>}
        {!loading && error && (
          <section className={`${card} mt-5 text-center`}>
            <p className="text-sm font-bold text-red-700">⚠️ {error}</p>
            <button type="button" onClick={load} className={`${btn} mt-4`}>{L("আবার চেষ্টা করুন", "Try again")}</button>
          </section>
        )}

        {!loading && !error && tab === "academic" && (
          <div className="mt-4 grid items-start gap-4">
            <section className={card}>
              <h2 className={h2}>{L("আমার University", "My university")}</h2>
              <form className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3" onSubmit={(ev) => {
                const { get } = formData(ev);
                setProfile({
                  university: get("university"), department: get("department"), semester: get("semester"),
                  targetCgpa: Number(get("targetCgpa")) || 0,
                  attendanceTarget: Number(get("attendanceTarget")) || 75,
                });
              }}>
                <input name="university" defaultValue={profile.university} placeholder={L("University-র নাম", "University name")} aria-label="University" className={input} />
                <input name="department" defaultValue={profile.department} placeholder={L("Department", "Department")} aria-label="Department" className={input} />
                <input name="semester" defaultValue={profile.semester} placeholder={L("বর্তমান semester", "Current semester")} aria-label="Semester" className={input} />
                <input name="targetCgpa" type="number" step="0.01" min="0" max="4" defaultValue={profile.targetCgpa || ""} placeholder={L("Target CGPA (যেমন 3.75)", "Target CGPA (e.g. 3.75)")} aria-label="Target CGPA" className={input} />
                <input name="attendanceTarget" type="number" min="1" max="100" defaultValue={profile.attendanceTarget || 75} placeholder={L("Attendance target %", "Attendance target %")} aria-label="Attendance target" className={input} />
                <button type="submit" className={btn}>{L("সংরক্ষণ করুন", "Save")}</button>
              </form>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-2xl bg-[#256B52] p-4 text-white">
                  <p className="text-xs font-bold text-[#DDF491]">CGPA</p>
                  <p className="font-display text-3xl font-extrabold">{cgpa.cgpa === null ? "—" : bnDigits(cgpa.cgpa.toFixed(2), lang)}</p>
                  <p className="text-xs font-semibold text-white/70">{L(`মোট credit ${bnDigits(cgpa.credits, lang)}`, `${cgpa.credits} credits done`)}{profile.targetCgpa ? ` · ${L("লক্ষ্য", "Target")} ${bnDigits(profile.targetCgpa, lang)}` : ""}</p>
                </div>
                <div className="rounded-2xl bg-[#E9F4C4] p-4">
                  <p className="text-xs font-bold text-[#256B52]">{L("Course", "Courses")}</p>
                  <p className="font-display text-3xl font-extrabold text-[#256B52]">{bnDigits(data.courses.length, lang)}</p>
                  <p className="text-xs font-semibold text-[#256B52]/70">{profile.semester || L("semester দেওয়া নেই", "No semester set")}</p>
                </div>
                <div className="rounded-2xl bg-white p-4">
                  <p className="text-xs font-bold text-[#686D68]">{L("Attendance সতর্কতা", "Attendance warnings")}</p>
                  <p className="font-display text-3xl font-extrabold text-[#101412]">{bnDigits(data.courses.filter((c) => attendanceInfo(c, profile.attendanceTarget || 75).warning).length, lang)}</p>
                  <p className="text-xs font-semibold text-[#686D68]">{L(`লক্ষ্য ${bnDigits(profile.attendanceTarget || 75, lang)}%`, `Target ${profile.attendanceTarget || 75}%`)}</p>
                </div>
              </div>
            </section>

            <section className="grid items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
              <form className={card} onSubmit={(ev) => {
                const { get, reset } = formData(ev);
                if (!get("name")) return;
                addTo("courses", {
                  id: uid(), name: get("name"), code: get("code"), credit: Number(get("credit")) || 3,
                  teacher: get("teacher"), semester: get("semester") || profile.semester,
                  totalClasses: Number(get("totalClasses")) || 0, present: Number(get("present")) || 0,
                  gradePoint: Number(get("gradePoint")) || 0,
                });
                reset();
              }}>
                <h2 className={h2}>{L("Course যোগ করুন", "Add course")}</h2>
                <div className="mt-3 grid gap-2.5">
                  <input name="name" required placeholder={L("Course-এর নাম", "Course name")} aria-label="Course name" className={input} />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input name="code" placeholder={L("Code (CSE 2101)", "Code (CSE 2101)")} aria-label="Course code" className={input} />
                    <input name="credit" type="number" step="0.5" min="0" max="30" placeholder="Credit" aria-label="Credit" className={input} />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input name="teacher" placeholder={L("শিক্ষক", "Teacher")} aria-label="Teacher" className={input} />
                    <input name="semester" placeholder="Semester" aria-label="Semester" className={input} />
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <input name="totalClasses" type="number" min="0" placeholder={L("মোট class", "Total classes")} aria-label="Total classes" className={input} />
                    <input name="present" type="number" min="0" placeholder={L("উপস্থিত", "Present")} aria-label="Present" className={input} />
                    <input name="gradePoint" type="number" step="0.01" min="0" max="4" placeholder="Grade point" aria-label="Grade point" className={input} />
                  </div>
                  <button type="submit" className={btn}>{L("যোগ করুন", "Add course")}</button>
                </div>
              </form>
              <div className="grid gap-2.5">
                {data.courses.map((c) => {
                  const info = attendanceInfo(c, profile.attendanceTarget || 75);
                  return (
                    <Row key={c.id} danger={info.warning}
                      title={`${c.name}${c.code ? ` (${c.code})` : ""}`}
                      meta={[
                        c.semester, c.teacher, `${bnDigits(c.credit, lang)} credit`,
                        info.pct === null ? L("attendance দেওয়া নেই", "No attendance yet")
                          : `${L("উপস্থিতি", "Attendance")} ${bnDigits(info.pct, lang)}% (${bnDigits(info.present, lang)}/${bnDigits(info.total, lang)})`,
                        info.warning ? L(`⚠️ আরও ${bnDigits(info.mustAttend, lang)}টা class-এ থাকতেই হবে`, `⚠️ Must attend next ${info.mustAttend} classes`) : "",
                        !info.warning && info.pct !== null ? L(`${bnDigits(info.canMiss, lang)}টা miss করা যাবে`, `Can miss ${info.canMiss}`) : "",
                        c.gradePoint ? `GP ${bnDigits(c.gradePoint, lang)}` : "",
                      ].filter(Boolean).join(" · ")}>
                      <button type="button" aria-label={L("উপস্থিত বাড়ান", "Add present")} className={ghost}
                        onClick={() => patch("courses", data.courses.map((x) => (x.id === c.id ? { ...x, totalClasses: x.totalClasses + 1, present: x.present + 1 } : x)))}>+ {L("উপস্থিত", "Present")}</button>
                      <button type="button" aria-label={L("অনুপস্থিত বাড়ান", "Add absent")} className={ghost}
                        onClick={() => patch("courses", data.courses.map((x) => (x.id === c.id ? { ...x, totalClasses: x.totalClasses + 1 } : x)))}>+ {L("অনুপস্থিত", "Absent")}</button>
                      <button type="button" onClick={() => removeFrom("courses", c.id)} className={`${ghost} !text-red-700`}>{L("মুছুন", "Delete")}</button>
                    </Row>
                  );
                })}
                {!data.courses.length && <p className={`${card} text-sm font-semibold text-[#686D68]`}>{L("এখনো course নেই। বামে যোগ করুন।", "No courses yet. Add one.")}</p>}
              </div>
            </section>

            <section className="grid items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
              <form className={card} onSubmit={(ev) => {
                const { get, reset } = formData(ev);
                if (!get("name")) return;
                addTo("semesters", { id: uid(), name: get("name"), gpa: Number(get("gpa")) || 0, credits: Number(get("credits")) || 0 });
                reset();
              }}>
                <h2 className={h2}>{L("Semester ফলাফল", "Semester result")}</h2>
                <div className="mt-3 grid gap-2.5">
                  <input name="name" required placeholder={L("Semester-এর নাম", "Semester name")} aria-label="Semester name" className={input} />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input name="gpa" type="number" step="0.01" min="0" max="4" placeholder="GPA" aria-label="GPA" className={input} />
                    <input name="credits" type="number" step="0.5" min="0" placeholder="Credits" aria-label="Credits" className={input} />
                  </div>
                  <button type="submit" className={btn}>{L("যোগ করুন", "Add result")}</button>
                </div>
              </form>
              <div className="grid gap-2.5">
                {data.semesters.map((s) => (
                  <Row key={s.id} title={s.name} meta={`GPA ${bnDigits(s.gpa.toFixed(2), lang)} · ${bnDigits(s.credits, lang)} credits`}>
                    <button type="button" onClick={() => removeFrom("semesters", s.id)} className={`${ghost} !text-red-700`}>{L("মুছুন", "Delete")}</button>
                  </Row>
                ))}
                {!data.semesters.length && <p className={`${card} text-sm font-semibold text-[#686D68]`}>{L("আগের semester-এর GPA যোগ করলে CGPA হিসাব হবে।", "Add past semester GPAs to see your CGPA.")}</p>}
              </div>
            </section>
          </div>
        )}

        {!loading && !error && tab === "study" && (
          <section className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
            <div className="grid gap-4">
              <form className={card} onSubmit={(ev) => {
                const { get, reset } = formData(ev);
                addTo("studySessions", {
                  id: uid(), date: get("date") || today, subject: get("subject") || L("পড়া", "Study"),
                  planned: Number(get("planned")) || 0, actual: Number(get("actual")) || 0, note: get("note"),
                });
                reset();
              }}>
                <h2 className={h2}>{L("Study session যোগ করুন", "Add study session")}</h2>
                <div className="mt-3 grid gap-2.5">
                  <input name="subject" required placeholder={L("বিষয়", "Subject")} aria-label="Subject" className={input} />
                  <input name="date" type="date" defaultValue={today} aria-label="Date" className={input} />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input name="planned" type="number" min="0" placeholder={L("পরিকল্পনা (মিনিট)", "Planned minutes")} aria-label="Planned minutes" className={input} />
                    <input name="actual" type="number" min="0" placeholder={L("আসল (মিনিট)", "Actual minutes")} aria-label="Actual minutes" className={input} />
                  </div>
                  <input name="note" placeholder={L("Note (ইচ্ছা হলে)", "Note (optional)")} aria-label="Note" className={input} />
                  <button type="submit" className={btn}>{L("যোগ করুন", "Add session")}</button>
                </div>
              </form>
              <form className={card} onSubmit={(ev) => {
                const { get } = formData(ev);
                setProfile({ dailyStudyTarget: Number(get("dailyStudyTarget")) || 0 });
              }}>
                <h2 className={h2}>{L("দৈনিক লক্ষ্য", "Daily target")}</h2>
                <div className="mt-3 flex gap-2">
                  <input name="dailyStudyTarget" type="number" min="0" max="1440" defaultValue={profile.dailyStudyTarget || 120} aria-label="Daily study target minutes" className={`${input} flex-1`} />
                  <button type="submit" className={btn}>{L("সংরক্ষণ", "Save")}</button>
                </div>
                <p className={`${sub} mt-2`}>{L(`আজ পড়েছেন ${bnDigits(study.todayActual, lang)} মিনিট, লক্ষ্য ${bnDigits(profile.dailyStudyTarget || 0, lang)} মিনিট।`, `Today ${study.todayActual} of ${profile.dailyStudyTarget || 0} minutes.`)}</p>
              </form>
            </div>
            <div className="grid gap-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-[#E9F4C4] p-4"><p className="text-xs font-bold text-[#256B52]">{L("মোট পরিকল্পনা", "Total planned")}</p><p className="font-display text-2xl font-extrabold text-[#256B52]">{bnDigits(study.planned, lang)} {L("মিনিট", "min")}</p></div>
                <div className="rounded-2xl bg-[#256B52] p-4"><p className="text-xs font-bold text-[#DDF491]">{L("মোট আসল পড়া", "Total actual")}</p><p className="font-display text-2xl font-extrabold text-white">{bnDigits(study.actual, lang)} {L("মিনিট", "min")}</p></div>
              </div>
              {[...data.studySessions].sort((a, b) => b.date.localeCompare(a.date)).map((s) => (
                <Row key={s.id} title={s.subject}
                  meta={`${fmtDate(s.date, lang)} · ${L("পরিকল্পনা", "Planned")} ${bnDigits(s.planned, lang)} · ${L("আসল", "Actual")} ${bnDigits(s.actual, lang)} ${L("মিনিট", "min")}${s.note ? ` · ${s.note}` : ""}`}>
                  <button type="button" onClick={() => removeFrom("studySessions", s.id)} className={`${ghost} !text-red-700`}>{L("মুছুন", "Delete")}</button>
                </Row>
              ))}
              {!data.studySessions.length && <p className={`${card} text-sm font-semibold text-[#686D68]`}>{L("এখনো session নেই।", "No sessions yet.")}</p>}
            </div>
          </section>
        )}

        {!loading && !error && tab === "career" && (
          <section className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
            <form className={card} onSubmit={(ev) => {
              const { get, reset } = formData(ev);
              if (!get("title")) return;
              addTo("career", {
                id: uid(), type: get("type"), title: get("title"), org: get("org"),
                deadline: get("deadline"), status: get("status"), link: get("link"), note: get("note"),
              });
              reset();
            }}>
              <h2 className={h2}>{L("আবেদন যোগ করুন", "Add application")}</h2>
              <div className="mt-3 grid gap-2.5">
                <select name="type" aria-label="Type" className={input}>
                  <option value="job">Job</option><option value="internship">Internship</option>
                  <option value="scholarship">Scholarship</option><option value="interview">Interview</option>
                  <option value="certification">Certification</option>
                </select>
                <input name="title" required placeholder={L("পদের নাম", "Title")} aria-label="Title" className={input} />
                <input name="org" placeholder={L("কোম্পানি/প্রতিষ্ঠান", "Company / organisation")} aria-label="Organisation" className={input} />
                <div className="grid grid-cols-2 gap-2.5">
                  <input name="deadline" type="date" aria-label="Deadline" className={input} />
                  <select name="status" aria-label="Status" className={input}>
                    <option value="saved">Saved</option><option value="applied">Applied</option>
                    <option value="interview">Interview</option><option value="offer">Offer</option>
                    <option value="rejected">Rejected</option><option value="done">Done</option>
                  </select>
                </div>
                <input name="link" type="url" placeholder="Link (https://…)" aria-label="Link" className={input} />
                <input name="note" placeholder="Note" aria-label="Note" className={input} />
                <button type="submit" className={btn}>{L("যোগ করুন", "Add")}</button>
              </div>
            </form>
            <div className="grid gap-2.5">
              {[...data.career].sort((a, b) => (a.deadline || "9999").localeCompare(b.deadline || "9999")).map((c) => {
                const left = daysUntil(c.deadline, today);
                const urgent = left !== null && left <= 3 && !["offer", "rejected", "done"].includes(c.status);
                return (
                  <Row key={c.id} danger={urgent} title={`${c.title}${c.org ? ` · ${c.org}` : ""}`}
                    meta={[c.type, c.status, c.deadline && fmtDate(c.deadline, lang),
                      left !== null && (left < 0 ? L("সময় পেরিয়ে গেছে", "Deadline passed") : L(`${bnDigits(left, lang)} দিন বাকি`, `${left} days left`)),
                      c.note].filter(Boolean).join(" · ")}>
                    {c.link && <a href={c.link} target="_blank" rel="noreferrer" className={ghost}>{L("খুলুন ↗", "Open ↗")}</a>}
                    <select value={c.status} aria-label="Status" className="field !h-9 !w-auto !rounded-xl !text-xs"
                      onChange={(e) => patch("career", data.career.map((x) => (x.id === c.id ? { ...x, status: e.target.value } : x)))}>
                      {["saved", "applied", "interview", "offer", "rejected", "done"].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <button type="button" onClick={() => removeFrom("career", c.id)} className={`${ghost} !text-red-700`}>{L("মুছুন", "Delete")}</button>
                  </Row>
                );
              })}
              {!data.career.length && <p className={`${card} text-sm font-semibold text-[#686D68]`}>{L("এখনো আবেদন নেই।", "No applications yet.")}</p>}
            </div>
          </section>
        )}

        {!loading && !error && tab === "developer" && (
          <section className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
            <div className="grid gap-4">
              <form className={card} onSubmit={(ev) => {
                const { get } = formData(ev);
                setProfile({ github: get("github"), leetcode: get("leetcode") });
              }}>
                <h2 className={h2}>{L("আমার Profile", "My profiles")}</h2>
                <div className="mt-3 grid gap-2.5">
                  <input name="github" type="url" defaultValue={profile.github} placeholder="GitHub link (https://github.com/…)" aria-label="GitHub link" className={input} />
                  <input name="leetcode" type="url" defaultValue={profile.leetcode} placeholder="LeetCode link (https://leetcode.com/…)" aria-label="LeetCode link" className={input} />
                  <button type="submit" className={btn}>{L("সংরক্ষণ করুন", "Save")}</button>
                  <div className="flex gap-2">
                    {profile.github && <a href={profile.github} target="_blank" rel="noreferrer" className={ghost}>GitHub ↗</a>}
                    {profile.leetcode && <a href={profile.leetcode} target="_blank" rel="noreferrer" className={ghost}>LeetCode ↗</a>}
                  </div>
                </div>
              </form>
              <form className={card} onSubmit={(ev) => {
                const { get, reset } = formData(ev);
                if (!get("title")) return;
                addTo("devItems", {
                  id: uid(), type: get("type"), title: get("title"), link: get("link"),
                  progress: Number(get("progress")) || 0, done: false, note: get("note"),
                });
                reset();
              }}>
                <h2 className={h2}>{L("শেখা/Problem যোগ করুন", "Add learning / problem")}</h2>
                <div className="mt-3 grid gap-2.5">
                  <select name="type" aria-label="Type" className={input}>
                    <option value="dsa">DSA</option><option value="problem">Problem solving</option>
                    <option value="language">Language</option><option value="project">Project</option>
                    <option value="other">Other</option>
                  </select>
                  <input name="title" required placeholder={L("নাম (যেমন Binary Search)", "Title (e.g. Binary Search)")} aria-label="Title" className={input} />
                  <input name="link" type="url" placeholder="Link (https://…)" aria-label="Link" className={input} />
                  <input name="progress" type="number" min="0" max="100" placeholder={L("অগ্রগতি %", "Progress %")} aria-label="Progress" className={input} />
                  <input name="note" placeholder="Note" aria-label="Note" className={input} />
                  <button type="submit" className={btn}>{L("যোগ করুন", "Add")}</button>
                </div>
              </form>
            </div>
            <div className="grid gap-2.5">
              {data.devItems.map((d) => (
                <div key={d.id} className="rounded-2xl border border-[#D9D8D1] bg-white p-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button type="button" aria-pressed={d.done} aria-label={L("হয়ে গেছে", "Mark done")}
                      onClick={() => patch("devItems", data.devItems.map((x) => (x.id === d.id ? { ...x, done: !x.done, progress: !x.done ? 100 : x.progress } : x)))}
                      className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border-2 text-sm font-bold ${d.done ? "border-[#256B52] bg-[#256B52] text-[#DDF491]" : "border-[#256B52]/30 text-transparent"}`}>✓</button>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-sm font-bold ${d.done ? "text-[#686D68] line-through" : "text-[#101412]"}`}>{d.title}</span>
                      <span className="block text-xs font-bold text-[#686D68]">{[d.type, `${bnDigits(d.progress, lang)}%`, d.note].filter(Boolean).join(" · ")}</span>
                    </span>
                    {d.link && <a href={d.link} target="_blank" rel="noreferrer" className={ghost}>{L("খুলুন ↗", "Open ↗")}</a>}
                    <button type="button" onClick={() => removeFrom("devItems", d.id)} className={`${ghost} !text-red-700`}>{L("মুছুন", "Delete")}</button>
                  </div>
                  <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[#E3E2DB]">
                    <div className="h-full rounded-full bg-[#256B52]" style={{ width: `${d.progress}%` }} />
                  </div>
                </div>
              ))}
              {!data.devItems.length && <p className={`${card} text-sm font-semibold text-[#686D68]`}>{L("এখনো কিছু নেই। DSA বা problem যোগ করুন।", "Nothing yet. Add a DSA topic or problem.")}</p>}
            </div>
          </section>
        )}

        {!loading && !error && tab === "finance" && (
          <section className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
            <div className="grid gap-4">
              <form className={card} onSubmit={(ev) => {
                const { get, reset } = formData(ev);
                if (!get("title") || !(Number(get("amount")) > 0)) return;
                addTo("finance", {
                  id: uid(), type: get("type"), title: get("title"), category: get("category"),
                  amount: Number(get("amount")), date: get("date") || today,
                });
                reset();
              }}>
                <h2 className={h2}>{L("টাকার হিসাব যোগ করুন", "Add money entry")}</h2>
                <p className={`${sub} mt-1`}>{L("এই হিসাব শুধু আপনার account-এ থাকে।", "This stays private in your account.")}</p>
                <div className="mt-3 grid gap-2.5">
                  <select name="type" aria-label="Type" className={input}>
                    <option value="expense">{L("খরচ", "Expense")}</option>
                    <option value="income">{L("আয়", "Income")}</option>
                    <option value="savings">{L("সঞ্চয়", "Savings")}</option>
                  </select>
                  <input name="title" required placeholder={L("নাম", "Title")} aria-label="Title" className={input} />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input name="amount" type="number" min="0" step="any" required placeholder={L("টাকা ৳", "Amount ৳")} aria-label="Amount" className={input} />
                    <input name="category" placeholder={L("ভাগ (খাবার/যাতায়াত)", "Category")} aria-label="Category" className={input} />
                  </div>
                  <input name="date" type="date" defaultValue={today} aria-label="Date" className={input} />
                  <button type="submit" className={btn}>{L("যোগ করুন", "Add entry")}</button>
                </div>
              </form>
              <form className={card} onSubmit={(ev) => {
                const { get } = formData(ev);
                setProfile({ monthlyBudget: Number(get("monthlyBudget")) || 0 });
              }}>
                <h2 className={h2}>{L("মাসের বাজেট", "Monthly budget")}</h2>
                <div className="mt-3 flex gap-2">
                  <input name="monthlyBudget" type="number" min="0" defaultValue={profile.monthlyBudget || ""} placeholder="৳" aria-label="Monthly budget" className={`${input} flex-1`} />
                  <button type="submit" className={btn}>{L("সংরক্ষণ", "Save")}</button>
                </div>
                {profile.monthlyBudget > 0 && (
                  <p className={`${sub} mt-2`}>
                    {fin.expense > profile.monthlyBudget
                      ? L(`⚠️ বাজেটের চেয়ে ${money(fin.expense - profile.monthlyBudget)} বেশি খরচ হয়েছে।`, `⚠️ ${money(fin.expense - profile.monthlyBudget)} over budget.`)
                      : L(`বাজেটের ${money(profile.monthlyBudget - fin.expense)} বাকি আছে।`, `${money(profile.monthlyBudget - fin.expense)} of budget left.`)}
                  </p>
                )}
              </form>
            </div>
            <div className="grid gap-2.5">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[[L("আয়", "Income"), fin.income], [L("খরচ", "Expense"), fin.expense], [L("সঞ্চয়", "Savings"), fin.savings], [L("বাকি", "Balance"), fin.balance]].map(([label, value]) => (
                  <div key={label} className="rounded-2xl bg-[#E9F4C4] p-3.5">
                    <p className="text-[11px] font-bold text-[#256B52]">{label} · {L("এই মাস", "this month")}</p>
                    <p className="font-display text-lg font-extrabold text-[#256B52]">{money(value)}</p>
                  </div>
                ))}
              </div>
              {[...data.finance].sort((a, b) => b.date.localeCompare(a.date)).map((f) => (
                <Row key={f.id} title={f.title}
                  meta={`${fmtDate(f.date, lang)} · ${f.type}${f.category ? ` · ${f.category}` : ""} · ${money(f.amount)}`}>
                  <button type="button" onClick={() => removeFrom("finance", f.id)} className={`${ghost} !text-red-700`}>{L("মুছুন", "Delete")}</button>
                </Row>
              ))}
              {!data.finance.length && <p className={`${card} text-sm font-semibold text-[#686D68]`}>{L("এখনো হিসাব নেই।", "No entries yet.")}</p>}
            </div>
          </section>
        )}

        {!loading && !error && tab === "calendar" && (
          <section className="mt-4 grid gap-2.5">
            <p className="text-sm font-semibold text-[#686D68]">
              {L("Goal, assignment, exam, career আর revision, সব তারিখ এক জায়গায়। Class routine Student page-এ আছে।",
                "Goal, assignment, exam, career and revision dates in one place. Class routine is on the Student page.")}
            </p>
            {events.filter((e) => e.date >= today).map((e) => (
              <Row key={e.id} danger={daysUntil(e.date, today) <= 2} title={e.title}
                meta={`${fmtDate(e.date, lang)} · ${e.kind} · ${daysUntil(e.date, today) === 0 ? L("আজ", "Today") : L(`${bnDigits(daysUntil(e.date, today), lang)} দিন বাকি`, `${daysUntil(e.date, today)} days left`)}`} />
            ))}
            {!events.some((e) => e.date >= today) && <p className={`${card} text-sm font-semibold text-[#686D68]`}>{L("সামনে কোনো তারিখ নেই।", "No upcoming dates.")}</p>}
            <div className={`${card}`}>
              <h2 className={h2}>{L("আজকের class", "Today's classes")}</h2>
              <div className="mt-2 grid gap-2">
                {data.classes.filter((c) => c.day === new Date().getDay()).map((c) => (
                  <p key={c.id} className="text-sm font-bold text-[#101412]">{c.subject} <span className="font-semibold text-[#686D68]">{[c.start && `${c.start}${c.end ? `–${c.end}` : ""}`, c.room].filter(Boolean).join(" · ")}</span></p>
                ))}
                {!data.classes.some((c) => c.day === new Date().getDay()) && <p className="text-sm font-semibold text-[#686D68]">{L("আজ class নেই।", "No classes today.")}</p>}
              </div>
            </div>
          </section>
        )}

        {!loading && !error && tab === "tools" && (
          <section className="mt-4">
            <p className="text-sm font-semibold text-[#686D68]">
              {L("VersityReport-এর tool সরাসরি খুলুন, নতুন tab-এ যাবে।", "Open VersityReport tools directly, in a new tab.")}
            </p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {VERSITY_TOOLS.map((tool) => (
                <a key={tool.url} href={tool.url} target="_blank" rel="noreferrer"
                  className="rounded-2xl border border-[#D9D8D1] bg-white p-4 transition hover:bg-[#E9F4C4]">
                  <span className="font-display text-[15px] font-extrabold text-[#256B52]">{tool.name} ↗</span>
                  <span className="mt-1 block text-xs font-semibold text-[#686D68]">VersityReport · {L("ফ্রি, sign-up লাগে না", "Free, no sign-up")}</span>
                </a>
              ))}
            </div>
          </section>
        )}

        {!loading && !error && tab === "notifications" && (
          <section className="mt-4 grid gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#686D68]">{L("কাছের deadline আর সতর্কতা এখানে আসে।", "Near deadlines and warnings appear here.")}</p>
              {unread > 0 && (
                <button type="button" className={ghost}
                  onClick={() => save({ ...data, notificationsRead: [...new Set([...(data.notificationsRead || []), ...notifications.map((n) => n.id)])] })}>
                  {L("সব পড়া হয়েছে", "Mark all read")}
                </button>
              )}
            </div>
            {notifications.map((n) => (
              <div key={n.id} className={`flex flex-wrap items-center gap-2.5 rounded-2xl border p-3.5 ${n.read ? "border-[#D9D8D1] bg-white opacity-70" : "border-[#DDF491] bg-[#E9F4C4]"}`}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-[#101412]">{n.title}</span>
                  <span className="block text-xs font-bold text-[#686D68]">
                    {[n.kind, fmtDate(n.date, lang),
                      n.pct !== undefined ? `${L("উপস্থিতি", "Attendance")} ${bnDigits(n.pct, lang)}%` : "",
                      n.left !== null && n.left !== undefined ? (n.left < 0 ? L("সময় পেরিয়ে গেছে", "Overdue") : n.left === 0 ? L("আজ", "Today") : L(`${bnDigits(n.left, lang)} দিন বাকি`, `${n.left} days left`)) : "",
                    ].filter(Boolean).join(" · ")}
                  </span>
                </span>
                {!n.read && (
                  <button type="button" className={ghost}
                    onClick={() => save({ ...data, notificationsRead: [...new Set([...(data.notificationsRead || []), n.id])] })}>
                    {L("পড়েছি", "Mark read")}
                  </button>
                )}
              </div>
            ))}
            {!notifications.length && <p className={`${card} text-sm font-semibold text-[#686D68]`}>{L("এখন কোনো সতর্কতা নেই। 🎉", "No alerts right now. 🎉")}</p>}
          </section>
        )}
      </main>
    </div>
  );
}

export default function AcademicPage() {
  return (
    <Suspense fallback={<p className="p-8 text-center text-sm font-bold text-[#256B52]">Loading…</p>}>
      <AcademicInner />
    </Suspense>
  );
}
