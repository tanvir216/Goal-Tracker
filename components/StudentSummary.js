"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useLang } from "./Providers";
import { dateStr, bnDigits, fmtDate } from "@/lib/stats";
import { daysUntil } from "@/lib/student";

// Overview-তে ছোট করে: আজকের class, আসন্ন assignment, revision due।
export default function StudentSummary() {
  const { lang } = useLang();
  const bn = lang === "bn";
  const [data, setData] = useState(null);
  useEffect(() => {
    let live = true;
    fetch("/api/student", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((out) => { if (live && out?.student) setData(out.student); })
      .catch(() => {});
    return () => { live = false; };
  }, []);
  if (!data) return null;
  const today = dateStr();
  const todayClasses = (data.classes || []).filter((c) => c.day === new Date().getDay())
    .sort((a, b) => (a.start || "").localeCompare(b.start || ""));
  const nextAssignments = (data.assignments || []).filter((a) => !a.done)
    .sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999")).slice(0, 2);
  const dueRevisions = (data.revisions || []).filter((r) => !r.done && r.due && r.due <= today);
  if (!todayClasses.length && !nextAssignments.length && !dueRevisions.length) return null;
  return (
    <div className="rounded-2xl border border-[#D9D8D1] bg-[#FCF6EF] p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-extrabold text-[#101412]">🎓 {bn ? "Student" : "Student"}</h2>
        <Link href="/student" className="text-sm font-bold text-[#256B52]">{bn ? "সব দেখুন" : "View All"} →</Link>
      </div>
      <div className="mt-3 grid gap-2 text-sm font-semibold text-[#101412]">
        {todayClasses.map((c) => (
          <p key={c.id} className="truncate">🗓️ {bn ? "আজকের class" : "Today's class"}: <b>{c.subject}</b>{c.start ? ` · ${c.start}${c.end ? `–${c.end}` : ""}` : ""}{c.room ? ` · ${c.room}` : ""}</p>
        ))}
        {nextAssignments.map((a) => {
          const left = daysUntil(a.due, today);
          const urgent = left !== null && left <= 2;
          return (
            <p key={a.id} className={`truncate ${urgent ? "text-red-700" : ""}`}>
              ⏰ {a.title}{a.due ? ` · ${fmtDate(a.due, lang)}` : ""}
              {left !== null && (left < 0 ? (bn ? ` · ${bnDigits(-left, lang)} দিন দেরি!` : ` · ${-left} days late!`)
                : left === 0 ? (bn ? " · আজই জমা!" : " · Due today!")
                : bn ? ` · ${bnDigits(left, lang)} দিন বাকি` : ` · ${left} days left`)}
            </p>
          );
        })}
        {dueRevisions.length > 0 && (
          <p className="truncate">🔁 {bn ? `আজ ${bnDigits(dueRevisions.length, lang)}টা revision বাকি` : `${dueRevisions.length} revision${dueRevisions.length > 1 ? "s" : ""} due today`}: {dueRevisions.map((r) => r.topic).join(", ")}</p>
        )}
      </div>
    </div>
  );
}
