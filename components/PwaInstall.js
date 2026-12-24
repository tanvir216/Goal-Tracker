"use client";
import { useEffect, useRef, useState } from "react";
import { useLang } from "./Providers";
import { t } from "@/lib/i18n";

const DISMISS_KEY = "goal-tracker-install-dismissed";
const RESHOW_MS = 7 * 24 * 60 * 60 * 1000;

export default function PwaInstall() {
  const { lang } = useLang();
  const promptRef = useRef(null);
  const [show, setShow] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
    if (standalone) return;
    const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
    if (dismissedAt && Date.now() - dismissedAt < RESHOW_MS) return;
    const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
    const isSafari = /safari/i.test(window.navigator.userAgent) && !/crios|fxios/i.test(window.navigator.userAgent);
    if (isIos && isSafari) {
      setIos(true);
      const timer = setTimeout(() => setShow(true), 2500);
      return () => clearTimeout(timer);
    }
    function onPrompt(event) {
      event.preventDefault();
      promptRef.current = event;
      setShow(true);
    }
    function onInstalled() {
      promptRef.current = null;
      setShow(false);
    }
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setShow(false);
  }

  async function install() {
    const prompt = promptRef.current;
    if (!prompt) return;
    prompt.prompt();
    const choice = await prompt.userChoice.catch(() => null);
    promptRef.current = null;
    if (choice && choice.outcome === "accepted") {
      setShow(false);
    } else {
      dismiss();
    }
  }

  if (!show) return null;

  return (
    <div className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md sm:inset-x-auto sm:right-5 sm:bottom-5 sm:mx-0 sm:w-[380px]">
      <div className="overflow-hidden rounded-[2rem] border border-ink-900/10 bg-cream-50 p-4 shadow-[0_24px_50px_-24px_rgba(7,19,13,0.65)]">
        <div className="flex items-start gap-3">
          <img src="/icons/icon-192.png" alt="" className="h-14 w-14 shrink-0 rounded-2xl" />
          <div className="min-w-0 flex-1">
            <p className="font-display text-base font-extrabold text-ink-900">📲 {t(lang, "installApp")}</p>
            <p className="mt-1 text-sm leading-snug text-ink-900/60">
              {ios ? t(lang, "iosHint") : t(lang, "installNote")}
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
        {!ios && (
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={install}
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
  );
}
