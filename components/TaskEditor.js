"use client";
import { t } from "@/lib/i18n";
import { uid } from "@/lib/templates";
import { MAX_TASKS, MAX_TASK_MINUTES, MAX_TASK_TITLE } from "@/lib/blocks";
import { bnDigits, fmtHours } from "@/lib/stats";

export default function TaskEditor({ blocks, onChange, lang }) {
  const total = blocks.reduce((s, b) => s + (Number(b.minutes) || 0), 0);
  const patch = (index, next) => onChange(blocks.map((b, i) => (i === index ? { ...b, ...next } : b)));
  const remove = (index) => onChange(blocks.filter((_, i) => i !== index));
  const move = (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };
  const add = () => {
    if (blocks.length >= MAX_TASKS) return;
    onChange([...blocks, { id: uid(), title: "", minutes: 30 }]);
  };
  const iconBtn = "grid h-9 w-9 shrink-0 place-items-center rounded-full border border-ink-900/15 bg-cream-50 text-sm font-black text-ink-900 transition hover:bg-volt-400 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-cream-50";
  return (
    <div className="grid gap-3">
      {blocks.map((block, index) => (
        <div key={block.id} className="flex flex-wrap items-center gap-2 rounded-3xl border border-ink-900/10 bg-ink-900/5 px-3 py-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink-900 text-xs font-black text-volt-300">{bnDigits(index + 1, lang)}</span>
          <input
            type="text"
            value={block.title}
            maxLength={MAX_TASK_TITLE}
            placeholder={t(lang, "taskName")}
            aria-label={t(lang, "taskName")}
            onChange={(ev) => patch(index, { title: ev.target.value })}
            className="field min-w-40 flex-1 font-bold"
          />
          <input
            type="number"
            min="1"
            max={MAX_TASK_MINUTES}
            value={String(block.minutes)}
            aria-label={t(lang, "minutes")}
            onChange={(ev) => patch(index, { minutes: ev.target.value === "" ? "" : Number(ev.target.value) })}
            className="field !w-24 text-center font-bold"
          />
          <span className="text-xs font-bold uppercase tracking-wide text-ink-900/60">{t(lang, "minutes")}</span>
          <div className="ml-auto flex items-center gap-1.5">
            <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={t(lang, "moveUp")} title={t(lang, "moveUp")} className={iconBtn}>↑</button>
            <button type="button" onClick={() => move(index, 1)} disabled={index === blocks.length - 1} aria-label={t(lang, "moveDown")} title={t(lang, "moveDown")} className={iconBtn}>↓</button>
            <button
              type="button"
              onClick={() => remove(index)}
              disabled={blocks.length <= 1}
              aria-label={t(lang, "removeTask")}
              title={t(lang, "removeTask")}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-red-300 bg-red-500/10 text-sm font-black text-red-700 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-35"
            >
              ×
            </button>
          </div>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={add}
          disabled={blocks.length >= MAX_TASKS}
          className="ghost-btn rounded-full px-5 py-2.5 text-sm font-black disabled:cursor-not-allowed disabled:opacity-50"
        >
          + {t(lang, "addTask")}
        </button>
        <span className="ml-auto rounded-full bg-volt-400 px-3.5 py-1.5 text-xs font-black text-ink-900">
          {t(lang, "taskTotal")}: {bnDigits(fmtHours(total, lang), lang)} · {bnDigits(blocks.length, lang)}/{bnDigits(MAX_TASKS, lang)}
        </span>
      </div>
    </div>
  );
}
