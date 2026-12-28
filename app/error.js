"use client";
import { useEffect, useState } from "react";

// Friendly crash screen instead of Next.js' plain "Application error".
export default function ErrorPage({ error, reset }) {
  const [lang, setLang] = useState("bn");
  useEffect(() => {
    try {
      const saved = localStorage.getItem("goal-tracker-lang");
      if (saved === "en" || saved === "bn") setLang(saved);
    } catch {}
    console.error(error);
  }, [error]);

  async function clearCacheAndReload() {
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((reg) => reg.unregister()));
      }
    } catch {}
    window.location.reload();
  }

  const bn = lang === "bn";
  return (
    <main className="summit-bg grid min-h-screen place-items-center px-4">
      <div className="panel w-full max-w-md rounded-[2rem] p-8 text-center">
        <p className="text-5xl" aria-hidden="true">
          🏔️
        </p>
        <h1 className="headline mt-4 text-2xl text-ink-900">
          {bn ? "কিছু একটা আটকে গেছে" : "Something got stuck"}
        </h1>
        <p className="mt-2 text-sm font-semibold leading-relaxed text-ink-900/60">
          {bn
            ? "চিন্তা নেই, আপনার তথ্য server-এ নিরাপদ আছে। আবার চেষ্টা করুন, না হলে cache পরিষ্কার করে নতুন করে খুলুন।"
            : "No worries, your data is safe on the server. Try again, or clear the cache and reopen."}
        </p>
        <div className="mt-6 grid gap-2.5">
          <button
            onClick={() => reset()}
            className="grad-btn rounded-full px-6 py-3.5 font-display text-sm font-bold"
          >
            {bn ? "আবার চেষ্টা করুন" : "Try again"}
          </button>
          <button
            onClick={clearCacheAndReload}
            className="ghost-btn rounded-full px-6 py-3.5 text-sm font-bold"
          >
            {bn ? "Cache পরিষ্কার করে খুলুন" : "Clear cache and reopen"}
          </button>
          <a href="/" className="px-6 py-2 text-sm font-bold text-volt-400">
            {bn ? "হোমে ফিরুন" : "Back to home"}
          </a>
        </div>
      </div>
    </main>
  );
}
