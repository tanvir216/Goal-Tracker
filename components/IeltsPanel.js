"use client";
import { useState } from "react";
import { GRAMMAR_TOPICS, VOCAB_TOPICS, ROADMAP, uid } from "@/lib/templates";
import { t } from "@/lib/i18n";

const SKILLS = ["listening", "reading", "writing", "speaking"];
const overall = (s) => Math.round(((+s.listening + +s.reading + +s.writing + +s.speaking) / 4) * 2) / 2;

function Labeled({ label, children }) {
  return (
    <div className="w-full min-w-0">
      <span className="field-label">{label}</span>
      {children}
    </div>
  );
}

export default function IeltsPanel({ goal, lang, onChange }) {
  const ielts = goal.ielts;
  const [score, setScore] = useState({ type: "baseline", date: new Date().toISOString().slice(0, 10), listening: 6, reading: 6, writing: 6, speaking: 6 });
  const [word, setWord] = useState({ topic: "Education", word: "", meaning: "", collocation: "", wordForm: "", example: "" });
  const [err, setErr] = useState({ skill: "writing", mistake: "", correction: "", reason: "" });
  if (!ielts) return null;
  const latest = ielts.scores?.[ielts.scores.length - 1];
  const weakest = latest ? [...SKILLS].sort((a, b) => latest[a] - latest[b]).slice(0, 2) : [];

  const update = (patch) => onChange({ ...goal, ielts: { ...ielts, ...patch } });

  return (
    <div className="grid gap-4">
      <section className="panel rounded-[2rem] p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="font-display text-xl font-black uppercase text-ink-900">🎓 {t(lang, "scores")}</h3>
          <span className="rounded-full bg-volt-400 px-3.5 py-1 text-xs font-black text-ink-900">
            Target L{ielts.target.listening} R{ielts.target.reading} W{ielts.target.writing} S{ielts.target.speaking} = {ielts.target.overall}
          </span>
        </div>
        {latest && (
          <p className="mt-3 inline-block rounded-full border border-red-300 bg-red-500/12 px-4 py-1.5 text-sm font-bold text-red-700">
            {t(lang, "weakest")}: {weakest.map((s) => `${s} ${latest[s]}`).join(", ")}
          </p>
        )}
        {(ielts.scores || []).length > 0 && (
          <div className="mt-5 flex items-end gap-3 overflow-x-auto rounded-3xl border border-ink-900/10 bg-ink-900/5 p-4 pb-3" aria-label="score graph">
            {ielts.scores.map((s, i) => (
              <div key={i} className="flex min-w-16 flex-col items-center gap-1.5">
                <span className="font-display text-sm font-black text-ember-500">{overall(s)}</span>
                <div className="bar-grow w-10 rounded-t-xl bg-gradient-to-t from-ink-800 via-volt-500 to-volt-400" style={{ height: `${overall(s) * 13}px` }} />
                <span className="text-center text-[10px] font-bold leading-tight text-ink-900/60">{s.type}<br />{s.date}</span>
              </div>
            ))}
          </div>
        )}
        <div className="mt-5 grid gap-3 sm:grid-cols-3 lg:grid-cols-7">
          <Labeled label="Type">
            <select value={score.type} onChange={(e) => setScore({ ...score, type: e.target.value })} className="field w-full">
              {["baseline", "mock", "retest"].map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </Labeled>
          <Labeled label="Date">
            <input type="date" value={score.date} onChange={(e) => setScore({ ...score, date: e.target.value })} className="field w-full" />
          </Labeled>
          {SKILLS.map((s) => (
            <Labeled key={s} label={s}>
              <input type="number" step="0.5" min="0" max="9" value={String(score[s])}
                onChange={(e) => setScore({ ...score, [s]: Number(e.target.value) })} className="field w-full text-center font-bold" />
            </Labeled>
          ))}
          <div className="flex items-end">
            <button onClick={() => update({ scores: [...(ielts.scores || []), { ...score, id: uid() }] })}
              className="grad-btn h-12 w-full rounded-xl font-display text-sm font-black uppercase">
              {t(lang, "addScore")}
            </button>
          </div>
        </div>
        <div className="mt-4 grid gap-2">
          {(ielts.scores || []).map((s) => (
            <div key={s.id} className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-ink-900/10 bg-ink-900/5 px-4 py-2.5 text-sm text-ink-900/60">
              <span className="rounded-full bg-volt-400/25 px-3 py-1 text-xs font-black text-ink-900/60">{s.type} · {s.date}</span>
              <span>L{s.listening} R{s.reading} W{s.writing} S{s.speaking} → <b className="text-ember-500">{overall(s)}</b></span>
              <button onClick={() => update({ scores: ielts.scores.filter((x) => x.id !== s.id) })}
                className="ml-auto rounded-full border border-red-300 bg-red-500/10 px-3.5 py-1 text-xs font-bold text-red-700 transition hover:bg-red-500/20">
                {t(lang, "delete")}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="panel rounded-[2rem] p-6 sm:p-7">
        <h3 className="font-display text-xl font-black uppercase text-ink-900">✍️ {t(lang, "grammar")}</h3>
        <div className="mt-4 grid gap-3">
          {GRAMMAR_TOPICS.map((topic) => (
            <div key={topic} className="grid items-center gap-2 rounded-2xl border border-ink-900/10 bg-ink-900/5 px-4 py-3 sm:grid-cols-[220px_1fr_52px]">
              <span className="text-sm font-bold text-ink-900/60">{topic}</span>
              <input type="range" aria-label={topic} min="0" max="100" step="5"
                value={ielts.grammar?.[topic] || 0}
                onChange={(e) => update({ grammar: { ...ielts.grammar, [topic]: Number(e.target.value) } })}
                className="summit-range w-full" />
              <span className="font-display text-sm font-black text-ember-500 sm:text-right">{ielts.grammar?.[topic] || 0}%</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel rounded-[2rem] p-6 sm:p-7">
        <h3 className="font-display text-xl font-black uppercase text-ink-900">📚 {t(lang, "vocab")}</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Labeled label="Topic">
            <select value={word.topic} onChange={(e) => setWord({ ...word, topic: e.target.value })} className="field w-full">
              {VOCAB_TOPICS.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </Labeled>
          <Labeled label="Word">
            <input type="text" value={word.word} onChange={(e) => setWord({ ...word, word: e.target.value })} className="field w-full" />
          </Labeled>
          <Labeled label="Meaning">
            <input type="text" value={word.meaning} onChange={(e) => setWord({ ...word, meaning: e.target.value })} className="field w-full" />
          </Labeled>
          <Labeled label="Collocation">
            <input type="text" placeholder="make a decision" value={word.collocation} onChange={(e) => setWord({ ...word, collocation: e.target.value })} className="field w-full" />
          </Labeled>
          <Labeled label="Word form">
            <input type="text" placeholder="decide → decision → decisive" value={word.wordForm} onChange={(e) => setWord({ ...word, wordForm: e.target.value })} className="field w-full" />
          </Labeled>
          <Labeled label="Example sentence">
            <input type="text" value={word.example} onChange={(e) => setWord({ ...word, example: e.target.value })} className="field w-full" />
          </Labeled>
        </div>
        <button
          disabled={!word.word.trim()}
          onClick={() => { update({ vocab: [{ ...word, id: uid() }, ...(ielts.vocab || [])] }); setWord({ ...word, word: "", meaning: "", collocation: "", wordForm: "", example: "" }); }}
          className="grad-btn mt-4 rounded-full px-6 py-3 font-display text-sm font-black uppercase disabled:cursor-not-allowed"
        >
          {t(lang, "addWord")}
        </button>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(ielts.vocab || []).map((w) => (
            <div key={w.id} className="panel-hover rounded-3xl border border-ink-900/10 bg-ink-900/5 p-4 text-sm text-ink-900/60">
              <div className="flex items-center gap-2">
                <b className="font-display text-base text-ink-900">{w.word}</b>
                <span className="rounded-full bg-volt-400/25 px-2.5 py-0.5 text-[11px] font-black text-ink-900/60">{w.topic}</span>
                <button onClick={() => update({ vocab: ielts.vocab.filter((x) => x.id !== w.id) })}
                  className="ml-auto grid h-7 w-7 place-items-center rounded-full border border-red-300 bg-red-500/10 font-bold text-red-700 transition hover:bg-red-500/20">×</button>
              </div>
              <p className="mt-1.5">{w.meaning}</p>
              {w.collocation && <p className="mt-1 text-ink-900/60">🔗 {w.collocation}</p>}
              {w.wordForm && <p className="mt-1 text-ink-900/60">🔤 {w.wordForm}</p>}
              {w.example && <p className="mt-1 italic text-ink-900/60">“{w.example}”</p>}
            </div>
          ))}
        </div>
      </section>

      <section className="panel rounded-[2rem] p-6 sm:p-7">
        <h3 className="font-display text-xl font-black uppercase text-ink-900">📝 {t(lang, "errors")}</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Labeled label="Skill">
            <select value={err.skill} onChange={(e) => setErr({ ...err, skill: e.target.value })} className="field w-full">
              {SKILLS.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </Labeled>
          <Labeled label="Mistake">
            <input type="text" value={err.mistake} onChange={(e) => setErr({ ...err, mistake: e.target.value })} className="field w-full" />
          </Labeled>
          <Labeled label="Correction">
            <input type="text" value={err.correction} onChange={(e) => setErr({ ...err, correction: e.target.value })} className="field w-full" />
          </Labeled>
          <Labeled label="Reason">
            <input type="text" value={err.reason} onChange={(e) => setErr({ ...err, reason: e.target.value })} className="field w-full" />
          </Labeled>
        </div>
        <button
          disabled={!err.mistake.trim()}
          onClick={() => { update({ errors: [{ ...err, id: uid(), date: new Date().toISOString().slice(0, 10) }, ...(ielts.errors || [])] }); setErr({ ...err, mistake: "", correction: "", reason: "" }); }}
          className="grad-btn mt-4 rounded-full px-6 py-3 font-display text-sm font-black uppercase disabled:cursor-not-allowed"
        >
          {t(lang, "addError")}
        </button>
        <div className="mt-4 grid gap-2">
          {(ielts.errors || []).map((e) => (
            <div key={e.id} className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-red-400/25 bg-red-500/10 px-4 py-2.5 text-sm text-red-50/95">
              <span className="rounded-full bg-red-500/15 px-3 py-1 text-xs font-black text-red-700">{e.skill}</span>
              <span><s className="opacity-70">{e.mistake}</s> → <b className="text-ember-500">{e.correction}</b>{e.reason ? ` · ${e.reason}` : ""}</span>
              <button onClick={() => update({ errors: ielts.errors.filter((x) => x.id !== e.id) })}
                className="ml-auto grid h-7 w-7 place-items-center rounded-full border border-red-300 bg-red-500/10 font-bold text-red-700 transition hover:bg-red-500/20">×</button>
            </div>
          ))}
        </div>
      </section>

      <section className="panel rounded-[2rem] p-6 sm:p-7">
        <h3 className="font-display text-xl font-black uppercase text-ink-900">🗺️ {t(lang, "roadmap")} · Dec 2026 – Jun 2027</h3>
        <div className="relative mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ROADMAP.map((r, i) => (
            <div key={r.month} className="panel-hover relative overflow-hidden rounded-3xl border border-ink-900/10 bg-ink-900/5 p-5">
              <span className="font-display absolute -right-1 -top-3 select-none text-6xl font-black text-volt-600/10" aria-hidden="true">{i + 1}</span>
              <span className="rounded-full bg-volt-400 px-3 py-1 text-[11px] font-black uppercase tracking-wide text-ink-900">{r.month}</span>
              <p className="font-display mt-3 font-black uppercase text-ink-900">{lang === "bn" ? r.bn : r.en}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-900/60">{r.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
