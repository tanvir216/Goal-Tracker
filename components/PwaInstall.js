"use client";
import { useEffect, useState } from "react";
import { useLang } from "./Providers";
import { t } from "@/lib/i18n";
import { useInstall } from "./useInstall";

const DISMISS_KEY = "goal-tracker-install-dismissed";
const RESHOW_MS = 7 * 24 * 60 * 60 * 1000;

export default function PwaInstall() {
  const { lang } = useLang();
  const { canInstall, installed, isIos, install } = useInstall();
  const [dismissed, setDismissed] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      const hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.register("/sw.js").then((registration) => {
        registration.update().catch(() => {});
      }).catch(() => {});
      let refreshing = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!hadController || refreshing) return;
        if (sessionStorage.getItem("goal-tracker-sw-reloaded")) return;
        refreshing = true;
        sessionStorage.setItem("goal-tracker-sw-reloaded", "1");
        window.location.reload();
      });
    }
    const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
    setDismissed(Boolean(dismissedAt && Date.now() - dismissedAt < RESHOW_MS));
    const timer = setTimeout(() => setReady(true), 2500);
    return () => clearTimeout(timer);
  }, []);

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setDismissed(true);
  }

  async function onInstall() {
    const result = await install();
    if (result === "dismissed") dismiss();
  }

  const show = ready && !dismissed && !installed && (canInstall || isIos);
  if (!show) return null;

  return (
    <div className="animate-fade-up fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md sm:inset-x-auto sm:bottom-5 sm:right-5 sm:mx-0 sm:w-[380px]">
      <div className="overflow-hidden rounded-[2rem] border border-ink-900/10 bg-cream-50 shadow-[0_28px_60px_-24px_rgba(7,19,13,0.70)]">
        <div className="h-1.5 bg-gradient-to-r from-volt-400 via-volt-500 to-ember-500" />
        <div className="p-4">
          <div className="flex items-start gap-3">
            <img src="/icons/icon-192.png" alt="" className="h-14 w-14 shrink-0 shadow-panel" style={{ borderRadius: "28%" }} />
            <div className="min-w-0 flex-1">
              <p className="font-display text-base font-extrabold text-ink-900">📲 {t(lang, "installApp")}</p>
              <p className="mt-1 text-sm leading-snug text-ink-900/60">
                {isIos && !canInstall ? t(lang, "iosHint") : t(lang, "installNote")}
              </p>
            </div>
            <button
              type="button"
              onClick={dismiss}
              aria-label={t(lang, "later")}
              className="shrink-0 rounded-lg px-2 py-1 text-lg leading-none text-ink-900/60 transition hover:bg-ink-900/10 hover:text-ink-900"
            >
              ×
            </button>
          </div>
          {canInstall && (
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={onInstall}
                className="grad-btn h-11 flex-1 rounded-full text-sm font-extrabold uppercase tracking-wide"
              >
                {t(lang, "installBtn")}
              </button>
              <button
                type="button"
                onClick={dismiss}
                className="h-11 rounded-full border border-ink-900/20 bg-cream-50 px-4 text-sm font-bold text-ink-900 transition hover:border-ink-900"
              >
                {t(lang, "later")}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
