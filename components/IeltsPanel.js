"use client";
import { useMemo, useState } from "react";
import { GRAMMAR_TOPICS, VOCAB_TOPICS, ROADMAP, uid } from "@/lib/templates";
import { t } from "@/lib/i18n";
import { addDays, bnDigits, dateStr, fmtDate, srsNext } from "@/lib/stats";

const SKILLS = ["listening", "reading", "writing", "speaking"];
const overallOf = (s) => (typeof s.overall === "number" ? s.overall : Math.round(((+s.listening + +s.reading + +s.writing + +s.speaking) / 4) * 2) / 2);
const band = (v, lang) => bnDigits(Number(v || 0).toFixed(1), lang);

function Labeled({ label, children }) {
  return (
    <div className="w-full min-w-0">
      <span className="field-label">{label}</span>
      {children}
    </div>
  );
}

function ScoreGraph({ scores, target, lang }) {
  const sorted = [...scores].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  if (sorted.length < 2) {
    return <p className="mt-4 rounded-2xl border border-ink-900/10 bg-ink-900/5 px-4 py-3 text-sm font-semibold text-ink-900/60">{t(lang, "mockGraphHint")}</p>;
  }
  const W = 560, H = 220, L = 38, R = 14, T = 16, B = 34;
  const x = (i) => L + (i / (sorted.length - 1)) * (W - L - R);
  const y = (v) => T + (1 - Math.max(0, Math.min(9, v)) / 9) * (H - T - B);
  const points = sorted.map((s, i) => `${x(i)},${y(overallOf(s))}`).join(" ");
  const targetY = y(target?.overall || 0);
  return (
    <div className="mt-5 overflow-x-auto rounded-3xl border border-ink-900/10 bg-ink-900/5 p-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[320px] w-full" role="img" aria-label={t(lang, "mockGraph")}>
        {[5, 6, 7, 8, 9].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="rgba(7,19,13,0.12)" strokeWidth="1" />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fontWeight="700" fill="rgba(7,19,13,0.55)">{bnDigits(v, lang)}</text>
          </g>
        ))}
        {target?.overall ? (
          <g>
            <line x1={L} x2={W - R} y1={targetY} y2={targetY} stroke="#ff6b00" strokeWidth="2" strokeDasharray="6 5" />
            <text x={W - R} y={targetY - 6} textAnchor="end" fontSize="11" fontWeight="800" fill="#ff6b00">
              {t(lang, "target")} {band(target.overall, lang)}
            </text>
          </g>
        ) : null}
        <polyline points={points} fill="none" stroke="#5da80e" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        {sorted.map((s, i) => (
          <g key={s.id || i}>
            <circle cx={x(i)} cy={y(overallOf(s))} r="5" fill="#a8e61e" stroke="#07130d" strokeWidth="2" />
            <text x={x(i)} y={y(overallOf(s)) - 11} textAnchor="middle" fontSize="12" fontWeight="800" fill="#ff6b00">{band(overallOf(s), lang)}</text>
            <text x={x(i)} y={H - 10} textAnchor="middle" fontSize="10" fontWeight="700" fill="rgba(7,19,13,0.55)">
              {bnDigits(String(s.date || "").slice(5), lang)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function IeltsPanel({ goal, lang, onChange }) {
  const ielts = goal.ielts;
  const today = dateStr();
  const [score, setScore] = useState({ type: "baseline", date: today, listening: 6, reading: 6, writing: 6, speaking: 6 });
  const [word, setWord] = useState({ topic: "Education", word: "", meaning: "", collocation: "", wordForm: "", example: "" });
  const [err, setErr] = useState({ skill: "writing", mistake: "", correct: "", rule: "" });
  const [revealed, setRevealed] = useState(false);
  const [reviewIndex, setReviewIndex] = useState(0);

  const dueWords = useMemo(
    () => (ielts?.vocab || []).filter((w) => !w.nextReview || w.nextReview <= today),
    [ielts?.vocab, today]
  );

  if (!ielts) return null;
  const scores = ielts.scores || [];
  const latest = scores.length ? [...scores].sort((a, b) => String(a.date).localeCompare(String(b.date)))[scores.length - 1] : null;
  const weakest = latest ? [...SKILLS].sort((a, b) => latest[a] - latest[b]).slice(0, 2) : [];
  const grammarValues = GRAMMAR_TOPICS.map((topic) => Number(ielts.grammar?.[topic]) || 0);
  const grammarPct = grammarValues.length ? Math.round(grammarValues.reduce((s, v) => s + v, 0) / grammarValues.length) : 0;
  const reviewCard = dueWords.length ? dueWords[Math.min(reviewIndex, dueWords.length - 1)] : null;

  const update = (patch) => onChange({ ...goal, ielts: { ...ielts, ...patch } });

  function reviewWord(known) {
    if (!reviewCard) return;
    const next = srsNext(reviewCard.srsLevel || 0, known);
    update({
      vocab: (ielts.vocab || []).map((w) =>
        w.id === reviewCard.id
          ? { ...w, srsLevel: next.level, nextReview: addDays(today, next.days), lastReviewed: today }
          : w
      ),
    });
    setRevealed(false);
    setReviewIndex(0);
  }

  return (
    <div className="grid gap-4">
      <section className="panel rounded-[2rem] p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="font-display text-xl font-black uppercase text-ink-900">🎓 {t(lang, "scores")}</h3>
          <span className="rounded-full bg-volt-400 px-3.5 py-1 text-xs font-black text-ink-900">
            {t(lang, "target")} L{band(ielts.target?.listening, lang)} R{band(ielts.target?.reading, lang)} W{band(ielts.target?.writing, lang)} S{band(ielts.target?.speaking, lang)} = {band(ielts.target?.overall, lang)}
          </span>
        </div>
        {latest && (
          <p className="mt-3 inline-block rounded-full border border-red-300 bg-red-500/12 px-4 py-1.5 text-sm font-bold text-red-700">
            {t(lang, "weakest")}: {weakest.map((s) => `${s} ${band(latest[s], lang)}`).join(", ")}
          </p>
        )}
        <h4 className="font-display mt-5 text-sm font-black uppercase tracking-widest text-ink-900">📈 {t(lang, "mockGraph")}</h4>
        <ScoreGraph scores={scores} target={ielts.target} lang={lang} />
        {latest && (
          <div className="mt-5">
            <p className="font-display text-sm font-black uppercase tracking-widest text-ink-900">{t(lang, "latestVsTarget")}</p>
            <div className="mt-3 grid gap-2.5">
              {SKILLS.map((s) => {
                const value = Number(latest[s]) || 0;
                const goalBand = Number(ielts.target?.[s]) || 0;
                return (
                  <div key={s} className="grid items-center gap-2 sm:grid-cols-[110px_1fr_110px]">
                    <span className="text-sm font-bold capitalize text-ink-900/60">{s}</span>
                    <div className="relative h-3.5 overflow-hidden rounded-full bg-ink-900/10">
                      <div className="h-full rounded-full bg-gradient-to-r from-ink-800 to-volt-400" style={{ width: `${Math.min(100, (value / 9) * 100)}%` }} />
                      {goalBand > 0 && <span className="absolute top-0 h-full w-1 bg-ember-500" style={{ left: `calc(${Math.min(100, (goalBand / 9) * 100)}% - 2px)` }} />}
                    </div>
                    <span className="text-sm font-black text-ink-900/70 sm:text-right">
                      {band(value, lang)} / {band(goalBand, lang)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        <div className="mt-5 grid gap-3 sm:grid-cols-3 lg:grid-cols-7">
          <Labeled label={t(lang, "scoreType")}>
            <select value={score.type} onChange={(e) => setScore({ ...score, type: e.target.value })} className="field w-full">
              {["baseline", "mock", "retest"].map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </Labeled>
          <Labeled label={t(lang, "date")}>
            <input type="date" value={score.date} onChange={(e) => setScore({ ...score, date: e.target.value })} className="field w-full" />
          </Labeled>
          {SKILLS.map((s) => (
            <Labeled key={s} label={s}>
              <input type="number" step="0.5" min="0" max="9" value={String(score[s])}
                onChange={(e) => setScore({ ...score, [s]: Number(e.target.value) })} className="field w-full text-center font-bold" />
            </Labeled>
          ))}
          <div className="flex items-end">
            <button onClick={() => update({ scores: [...scores, { ...score, overall: overallOf(score), id: uid() }] })}
              className="grad-btn h-12 w-full rounded-xl font-display text-sm font-black uppercase">
              {t(lang, "addScore")}
            </button>
          </div>
        </div>
        <div className="mt-4 grid gap-2">
          {scores.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-ink-900/10 bg-ink-900/5 px-4 py-2.5 text-sm text-ink-900/60">
              <span className="rounded-full bg-volt-400/25 px-3 py-1 text-xs font-black text-ink-900/60">{s.type} · {fmtDate(s.date, lang)}</span>
              <span>L{band(s.listening, lang)} R{band(s.reading, lang)} W{band(s.writing, lang)} S{band(s.speaking, lang)} → <b className="text-ember-500">{band(overallOf(s), lang)}</b></span>
              <button onClick={() => update({ scores: scores.filter((x) => x.id !== s.id) })}
                className="ml-auto rounded-full border border-red-300 bg-red-500/10 px-3.5 py-1 text-xs font-bold text-red-700 transition hover:bg-red-500/20">
                {t(lang, "delete")}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="panel rounded-[2rem] p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="font-display text-xl font-black uppercase text-ink-900">✍️ {t(lang, "grammar")}</h3>
          <span className="rounded-full bg-volt-400 px-3.5 py-1 text-xs font-black text-ink-900">
            {t(lang, "syllabusProgress")}: {bnDigits(grammarPct, lang)}%
          </span>
        </div>
        <div className="mt-4 h-3.5 overflow-hidden rounded-full bg-ink-900/10">
          <div className="h-full rounded-full bg-gradient-to-r from-ink-800 via-volt-500 to-volt-400 transition-all" style={{ width: `${grammarPct}%` }} />
        </div>
        <div className="mt-4 grid gap-3">
          {GRAMMAR_TOPICS.map((topic) => (
            <div key={topic} className="grid items-center gap-2 rounded-2xl border border-ink-900/10 bg-ink-900/5 px-4 py-3 sm:grid-cols-[220px_1fr_52px]">
              <span className="text-sm font-bold text-ink-900/60">{topic}</span>
              <input type="range" aria-label={topic} min="0" max="100" step="5"
                value={ielts.grammar?.[topic] || 0}
                onChange={(e) => update({ grammar: { ...ielts.grammar, [topic]: Number(e.target.value) } })}
                className="summit-range w-full" />
              <span className="font-display text-sm font-black text-ember-500 sm:text-right">{bnDigits(ielts.grammar?.[topic] || 0, lang)}%</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel rounded-[2rem] p-6 sm:p-7">
        <h3 className="font-display text-xl font-black uppercase text-ink-900">📚 {t(lang, "vocab")}</h3>
        <p className="mt-1 text-sm font-semibold text-ink-900/60">{t(lang, "vocabDueNote")}</p>

        <div className="mt-5 rounded-[1.8rem] border border-volt-500/60 bg-volt-400/15 p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-3">
            <h4 className="font-display text-base font-black uppercase text-ink-900">🔁 {t(lang, "reviewCards")}</h4>
            <span className="rounded-full bg-ink-900 px-3.5 py-1 text-xs font-black text-volt-300">
              {t(lang, "dueToday")}: {bnDigits(dueWords.length, lang)}
            </span>
          </div>
          {reviewCard ? (
            <div className="mt-4 rounded-3xl border border-ink-900/10 bg-cream-50 p-5 text-center">
              <p className="font-display text-3xl font-black text-ink-900">{reviewCard.word}</p>
              <p className="mt-1 text-xs font-black uppercase tracking-widest text-ember-500">
                {reviewCard.topic} · {t(lang, "level")} {bnDigits(reviewCard.srsLevel || 0, lang)}
              </p>
              {revealed ? (
                <div className="mt-4 grid gap-1.5 text-sm text-ink-900/70">
                  <p className="text-base font-bold text-ink-900">{reviewCard.meaning}</p>
                  {reviewCard.collocation && <p>🔗 {reviewCard.collocation}</p>}
                  {reviewCard.wordForm && <p>🔤 {reviewCard.wordForm}</p>}
                  {reviewCard.example && <p className="italic">“{reviewCard.example}”</p>}
                  <div className="mt-3 flex flex-wrap justify-center gap-2.5">
                    <button onClick={() => reviewWord(false)} className="rounded-full border border-red-300 bg-red-500/10 px-6 py-3 font-display text-sm font-black uppercase text-red-700 transition hover:bg-red-500/20">
                      ✗ {t(lang, "dontKnow")}
                    </button>
                    <button onClick={() => reviewWord(true)} className="grad-btn rounded-full px-6 py-3 font-display text-sm font-black uppercase">
                      ✓ {t(lang, "know")}
                    </button>
                  </div>
                </div>
              ) : (
                <button onClick={() => setRevealed(true)} className="grad-btn mt-4 rounded-full px-7 py-3 font-display text-sm font-black uppercase">
                  {t(lang, "revealMeaning")}
                </button>
              )}
            </div>
          ) : (
            <p className="mt-3 text-sm font-bold text-ink-900/60">🎉 {t(lang, "noDueCards")}</p>
          )}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Labeled label={t(lang, "topic")}>
            <select value={word.topic} onChange={(e) => setWord({ ...word, topic: e.target.value })} className="field w-full">
              {VOCAB_TOPICS.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </Labeled>
          <Labeled label={t(lang, "word")}>
            <input type="text" value={word.word} onChange={(e) => setWord({ ...word, word: e.target.value })} className="field w-full" />
          </Labeled>
          <Labeled label={t(lang, "meaning")}>
            <input type="text" value={word.meaning} onChange={(e) => setWord({ ...word, meaning: e.target.value })} className="field w-full" />
          </Labeled>
          <Labeled label={t(lang, "collocation")}>
            <input type="text" placeholder="make a decision" value={word.collocation} onChange={(e) => setWord({ ...word, collocation: e.target.value })} className="field w-full" />
          </Labeled>
          <Labeled label={t(lang, "wordForm")}>
            <input type="text" placeholder="decide → decision → decisive" value={word.wordForm} onChange={(e) => setWord({ ...word, wordForm: e.target.value })} className="field w-full" />
          </Labeled>
          <Labeled label={t(lang, "exampleSentence")}>
            <input type="text" value={word.example} onChange={(e) => setWord({ ...word, example: e.target.value })} className="field w-full" />
          </Labeled>
        </div>
        <button
          disabled={!word.word.trim()}
          onClick={() => {
            update({ vocab: [{ ...word, id: uid(), srsLevel: 0, nextReview: addDays(today, 1), lastReviewed: "" }, ...(ielts.vocab || [])] });
            setWord({ ...word, word: "", meaning: "", collocation: "", wordForm: "", example: "" });
          }}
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
              <p className="mt-2 text-xs font-bold text-ink-900/50">
                {t(lang, "level")} {bnDigits(w.srsLevel || 0, lang)}
                {w.nextReview ? ` · ${t(lang, "nextReview")}: ${fmtDate(w.nextReview, lang)}` : ""}
                {w.lastReviewed ? ` · ${t(lang, "lastReviewed")}: ${fmtDate(w.lastReviewed, lang)}` : ""}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="panel rounded-[2rem] p-6 sm:p-7">
        <h3 className="font-display text-xl font-black uppercase text-ink-900">📝 {t(lang, "errors")}</h3>
        <p className="mt-1 text-sm font-semibold text-ink-900/60">{t(lang, "errorHelp")}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Labeled label={t(lang, "skill")}>
            <select value={err.skill} onChange={(e) => setErr({ ...err, skill: e.target.value })} className="field w-full">
              {SKILLS.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </Labeled>
          <Labeled label={t(lang, "errorMistake")}>
            <input type="text" placeholder={t(lang, "errorMistakePh")} value={err.mistake} onChange={(e) => setErr({ ...err, mistake: e.target.value })} className="field w-full" />
          </Labeled>
          <Labeled label={t(lang, "errorCorrect")}>
            <input type="text" placeholder={t(lang, "errorCorrectPh")} value={err.correct} onChange={(e) => setErr({ ...err, correct: e.target.value })} className="field w-full" />
          </Labeled>
          <Labeled label={t(lang, "errorRule")}>
            <input type="text" placeholder={t(lang, "errorRulePh")} value={err.rule} onChange={(e) => setErr({ ...err, rule: e.target.value })} className="field w-full" />
          </Labeled>
        </div>
        <button
          disabled={!err.mistake.trim()}
          onClick={() => {
            update({ errors: [{ ...err, correction: err.correct, reason: err.rule, id: uid(), date: today }, ...(ielts.errors || [])] });
            setErr({ ...err, mistake: "", correct: "", rule: "" });
          }}
          className="grad-btn mt-4 rounded-full px-6 py-3 font-display text-sm font-black uppercase disabled:cursor-not-allowed"
        >
          {t(lang, "addError")}
        </button>
        <div className="mt-4 grid gap-2">
          {(ielts.errors || []).map((e) => (
            <div key={e.id} className="rounded-2xl border border-red-400/25 bg-red-500/10 px-4 py-3 text-sm text-ink-900/70">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-full bg-red-500/15 px-3 py-1 text-xs font-black text-red-700">{e.skill}</span>
                {e.date && <span className="text-xs font-bold text-ink-900/50">{fmtDate(e.date, lang)}</span>}
                <button onClick={() => update({ errors: ielts.errors.filter((x) => x.id !== e.id) })}
                  className="ml-auto grid h-7 w-7 place-items-center rounded-full border border-red-300 bg-red-500/10 font-bold text-red-700 transition hover:bg-red-500/20">×</button>
              </div>
              <p className="mt-2"><b className="text-red-700">{t(lang, "errorMistake")}:</b> <s className="opacity-80">{e.mistake}</s></p>
              <p className="mt-1"><b className="text-ink-900">{t(lang, "errorCorrect")}:</b> <b className="text-ember-500">{e.correct || e.correction}</b></p>
              {(e.rule || e.reason) && <p className="mt-1"><b className="text-ink-900">{t(lang, "errorRule")}:</b> {e.rule || e.reason}</p>}
            </div>
          ))}
        </div>
      </section>

      <section className="panel rounded-[2rem] p-6 sm:p-7">
        <h3 className="font-display text-xl font-black uppercase text-ink-900">🗺️ {t(lang, "roadmap")} · {bnDigits("Dec 2026 – Jun 2027", lang)}</h3>
        <div className="relative mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ROADMAP.map((r, i) => (
            <div key={r.month} className="panel-hover relative overflow-hidden rounded-3xl border border-ink-900/10 bg-ink-900/5 p-5">
              <span className="font-display absolute -right-1 -top-3 select-none text-6xl font-black text-volt-600/10" aria-hidden="true">{bnDigits(i + 1, lang)}</span>
              <span className="rounded-full bg-volt-400 px-3 py-1 text-[11px] font-black uppercase tracking-wide text-ink-900">{bnDigits(r.month, lang)}</span>
              <p className="font-display mt-3 font-black uppercase text-ink-900">{lang === "bn" ? r.bn : r.en}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-900/60">{r.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
