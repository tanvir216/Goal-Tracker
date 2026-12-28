"use client";
import { useEffect, useState } from "react";

// Last-resort crash screen (root layout itself failed). Self-contained styles
// because global CSS may not have loaded.
export default function GlobalError({ error, reset }) {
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
  const btn = {
    borderRadius: 999,
    padding: "14px 24px",
    fontWeight: 700,
    fontSize: 14,
    cursor: "pointer",
    width: "100%",
  };
  return (
    <html lang={bn ? "bn" : "en"}>
      <body
        style={{
          margin: 0,
          background: "#F6E8D2",
          color: "#3A2415",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <main
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            padding: 16,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 420,
              background: "#fff",
              borderRadius: 32,
              padding: 32,
              textAlign: "center",
              boxShadow: "0 24px 50px -28px rgba(59,36,21,.45)",
            }}
          >
            <p style={{ fontSize: 48, margin: 0 }} aria-hidden="true">
              🏔️
            </p>
            <h1 style={{ fontSize: 24, margin: "16px 0 8px" }}>
              {bn ? "কিছু একটা আটকে গেছে" : "Something got stuck"}
            </h1>
            <p
              style={{
                fontSize: 14,
                lineHeight: 1.6,
                color: "rgba(30,43,35,.65)",
                margin: "0 0 24px",
              }}
            >
              {bn
                ? "চিন্তা নেই, আপনার তথ্য server-এ নিরাপদ আছে। আবার চেষ্টা করুন, না হলে cache পরিষ্কার করে নতুন করে খুলুন।"
                : "No worries, your data is safe on the server. Try again, or clear the cache and reopen."}
            </p>
            <div style={{ display: "grid", gap: 10 }}>
              <button
                onClick={() => reset()}
                style={{
                  ...btn,
                  border: "none",
                  background: "#E85D04",
                  color: "#fff",
                }}
              >
                {bn ? "আবার চেষ্টা করুন" : "Try again"}
              </button>
              <button
                onClick={clearCacheAndReload}
                style={{
                  ...btn,
                  border: "1px solid rgba(30,43,35,.2)",
                  background: "#fff",
                  color: "#3A2415",
                }}
              >
                {bn ? "Cache পরিষ্কার করে খুলুন" : "Clear cache and reopen"}
              </button>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
