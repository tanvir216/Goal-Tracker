"use client";
import { useEffect, useRef, useState } from "react";
import { useLang } from "./Providers";
import { bnDigits } from "@/lib/stats";

export default function OtpForm({ email, initialWait = 60, mailSent = true, onVerified, onBack, backLabel }) {
  const { lang } = useLang();
  const bn = lang === "bn";
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [wait, setWait] = useState(initialWait);
  const inputs = useRef([]);

  useEffect(() => { setWait(initialWait); }, [initialWait]);
  useEffect(() => {
    if (wait <= 0) return;
    const id = setInterval(() => setWait((w) => Math.max(0, w - 1)), 1000);
    return () => clearInterval(id);
  }, [wait > 0]);
  useEffect(() => { inputs.current[0]?.focus(); }, []);

  function setDigit(index, value) {
    const clean = value.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }
    if (clean.length > 1) {
      const next = [...digits];
      clean.slice(0, 6).split("").forEach((d, i) => { next[i] = d; });
      setDigits(next);
      inputs.current[Math.min(5, clean.length)]?.focus();
      return;
    }
    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (index < 5) inputs.current[index + 1]?.focus();
  }

  function onKeyDown(index, event) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
    if (event.key === "ArrowLeft" && index > 0) inputs.current[index - 1]?.focus();
    if (event.key === "ArrowRight" && index < 5) inputs.current[index + 1]?.focus();
  }

  async function submit(event) {
    event.preventDefault();
    const code = digits.join("");
    if (code.length !== 6) {
      setError(bn ? "Email-এ পাঠানো ৬ ডিজিটের Code-টা পুরোটা বসান।" : "Enter the full 6-digit code from your email.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    const response = await fetch("/api/auth/verify-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newPassword ? { email, code, newPassword } : { email, code }),
    }).catch(() => null);
    const data = response ? await response.json().catch(() => ({})) : {};
    setBusy(false);
    if (!response || !response.ok) {
      setError(data.error || (bn ? "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।" : "Something went wrong. Please try again."));
      return;
    }
    onVerified(data.user);
  }

  async function resend() {
    if (wait > 0 || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    const response = await fetch("/api/auth/resend-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => null);
    const data = response ? await response.json().catch(() => ({})) : {};
    setBusy(false);
    if (!response || !response.ok) {
      setError(data.error || (bn ? "Code পাঠানো যায়নি। একটু পরে আবার চেষ্টা করুন।" : "Could not send the code. Please try again shortly."));
      return;
    }
    setDigits(["", "", "", "", "", ""]);
    setWait(data.resendWait || 60);
    setNotice(bn ? "নতুন Code পাঠানো হয়েছে। Inbox আর Spam ফোল্ডার দেখুন।" : "A new code was sent. Check your inbox and spam folder.");
    inputs.current[0]?.focus();
  }

  return (
    <div className="animate-fade-up">
      <p className="sticker bg-ember-500 text-white">✉️ {bn ? "Email যাচাই" : "Email verification"}</p>
      <h2 className="headline mt-4 text-4xl text-ink-900">
        {bn ? "Code বসান" : "Enter the code"}
      </h2>
      <p className="mt-3 text-sm font-semibold leading-relaxed text-ink-900/65">
        {bn
          ? <>আমরা <span className="font-bold text-ink-900">{email}</span> ঠিকানায় ৬ ডিজিটের একটা Code পাঠিয়েছি। Code-টা ১০ মিনিট valid থাকবে। না পেলে Spam ফোল্ডারটাও দেখুন।</>
          : <>We sent a 6-digit code to <span className="font-bold text-ink-900">{email}</span>. It stays valid for 10 minutes. Check spam if you do not see it.</>}
      </p>
      {!mailSent && (
        <p className="mt-4 rounded-2xl border border-ember-500/40 bg-ember-500/10 px-4 py-3 text-sm font-bold text-ink-900">
          {bn
            ? "Code পাঠাতে সমস্যা হয়েছে। নিচের বোতামে আবার পাঠানোর চেষ্টা করুন।"
            : "Sending the code ran into a problem. Use the resend button below to try again."}
        </p>
      )}
      <form onSubmit={submit} className="mt-7 grid gap-5">
        <div className="flex justify-between gap-2 sm:gap-3" role="group" aria-label={bn ? "৬ ডিজিটের Code" : "6-digit code"}>
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(el) => { inputs.current[index] = el; }}
              type="text"
              inputMode="numeric"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              aria-label={`${bn ? "ডিজিট" : "Digit"} ${bnDigits(index + 1, lang)}`}
              value={digit}
              onChange={(event) => setDigit(index, event.target.value)}
              onKeyDown={(event) => onKeyDown(index, event)}
              onPaste={(event) => {
                event.preventDefault();
                setDigit(0, event.clipboardData.getData("text"));
              }}
              className={`h-14 w-full min-w-0 rounded-2xl border-2 bg-white text-center text-2xl font-bold text-ink-900 shadow-sm outline-none transition focus:-translate-y-0.5 focus:border-ink-900 focus:shadow-[0_10px_24px_-12px_rgba(16,20,18,0.55)] focus:ring-4 focus:ring-volt-400/40 sm:h-16 ${digit ? "border-volt-500 bg-volt-400/10" : "border-ink-900/15"}`}
            />
          ))}
        </div>
        <div>
          <label htmlFor="otp-new-password" className="field-label">{bn ? "নতুন Password বসাতে চাইলে (ঐচ্ছিক, কমপক্ষে ৮ অক্ষর)" : "Set a new password (optional, at least 8 characters)"}</label>
          <input id="otp-new-password" type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder={bn ? "খালি রাখলে আগের Password-ই থাকবে" : "Leave empty to keep your current password"} className="field w-full" />
        </div>
        {error && (
          <p role="alert" className="w-full rounded-2xl border border-red-300 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-700">{error}</p>
        )}
        {notice && (
          <p className="w-full rounded-2xl border border-volt-500/50 bg-volt-400/15 px-4 py-3 text-sm font-bold text-ink-800">{notice}</p>
        )}
        <button type="submit" disabled={busy} className="grad-btn w-full rounded-full py-3.5 text-base font-bold tracking-wide disabled:cursor-not-allowed">
          {busy ? "..." : `${bn ? "যাচাই করে ঢুকুন" : "Verify and continue"} →`}
        </button>
      </form>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm font-bold">
        <button type="button" onClick={onBack} className="text-ink-900/60 underline decoration-volt-500 decoration-4 underline-offset-4 transition hover:text-ember-500">
          {backLabel || (bn ? "← অন্য Email ব্যবহার করুন" : "← Use another email")}
        </button>
        <button
          type="button"
          onClick={resend}
          disabled={wait > 0 || busy}
          className="rounded-full border border-ink-900/20 bg-cream-50 px-4 py-2 text-ink-900 transition enabled:hover:border-ink-900 enabled:hover:bg-volt-400/20 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {wait > 0
            ? (bn ? `আবার পাঠান (${bnDigits(wait, lang)} সেকেন্ড)` : `Resend in ${wait}s`)
            : (bn ? "আবার Code পাঠান" : "Resend code")}
        </button>
      </div>
      <p className="mt-6 rounded-2xl bg-ink-900/5 px-4 py-3 text-center text-xs font-bold leading-relaxed text-ink-900/60">
        🔒 {bn ? "Code কারো সঙ্গে Share করবেন না। Goal Tracker কখনো Code চাইবে না।" : "Never share this code. Goal Tracker will never ask for it."}
      </p>
    </div>
  );
}
