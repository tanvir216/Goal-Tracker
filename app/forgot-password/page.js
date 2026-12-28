"use client";
import { useState } from "react";
import Link from "next/link";
import TopBar from "@/components/TopBar";
import { useLang } from "@/components/Providers";
import { bnDigits } from "@/lib/stats";

export default function ForgotPasswordPage() {
  const { lang } = useLang();
  const bn = lang === "bn";
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [done, setDone] = useState(false);

  async function sendCode(e) {
    if (e) e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const r = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    }).catch(() => null);
    const data = r ? await r.json().catch(() => ({})) : {};
    setBusy(false);
    if (!r || !r.ok) {
      setError(
        data.error ||
          (bn
            ? "Code পাঠানো যায়নি। একটু পরে আবার চেষ্টা করুন।"
            : "Could not send the code. Please try again shortly."),
      );
      return;
    }
    setStep(2);
    setNotice(
      data.message ||
        (bn
          ? "ওই Email-এ Account থাকলে ৬ ডিজিটের Code পাঠানো হয়েছে। Inbox আর Spam ফোল্ডার দেখুন।"
          : "If an account exists for that email, a 6-digit code has been sent. Check your inbox and spam folder."),
    );
  }

  async function reset(e) {
    e.preventDefault();
    setError("");
    if (code.length !== 6) {
      setError(
        bn
          ? "Email-এ পাঠানো ৬ ডিজিটের Code-টা পুরোটা বসান।"
          : "Enter the full 6-digit code from your email.",
      );
      return;
    }
    if (newPassword.length < 8) {
      setError(
        bn
          ? "নতুন Password কমপক্ষে ৮ অক্ষরের হতে হবে।"
          : "New password must be at least 8 characters.",
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(
        bn
          ? "দুই জায়গার Password মিলছে না।"
          : "The two passwords do not match.",
      );
      return;
    }
    setBusy(true);
    const r = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        code,
        newPassword,
      }),
    }).catch(() => null);
    const data = r ? await r.json().catch(() => ({})) : {};
    setBusy(false);
    if (!r || !r.ok) {
      setError(
        data.error ||
          (bn
            ? "Password বদলানো যায়নি। Code ঠিক আছে কিনা দেখে আবার চেষ্টা করুন।"
            : "Could not reset the password. Check the code and try again."),
      );
      return;
    }
    setDone(true);
    setNotice("");
  }

  return (
    <div className="min-h-screen bg-cream-100">
      <TopBar />
      <main className="mx-auto w-full max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:pt-14">
        <section className="animate-fade-up grid overflow-hidden rounded-[2.5rem] border border-ink-900/10 bg-cream-50 shadow-[0_34px_70px_-30px_rgba(59,36,21,0.60)] lg:grid-cols-2">
          <div className="pitch-art relative p-8 text-white sm:p-12">
            <div className="relative flex h-full flex-col">
              <p className="sticker self-start bg-ember-500 text-white">
                ● {bn ? "Password ফেরত" : "Password recovery"}
              </p>
              <h1 className="headline mt-8 text-5xl text-white sm:text-6xl">
                {bn ? (
                  <>
                    Password
                    <br />
                    <span className="volt">ভুলে</span>
                    <br />
                    গেছেন?
                  </>
                ) : (
                  <>
                    Forgot
                    <br />
                    <span className="volt">your</span>
                    <br />
                    password?
                  </>
                )}
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-cream-100/80">
                {bn
                  ? "Email দিন, আমরা ৬ ডিজিটের একটা Code পাঠাব। Code বসিয়ে নতুন Password দিলেই আবার Board-এ ফিরতে পারবেন।"
                  : "Give us your email and we will send a 6-digit code. Enter it with a new password and you are back on the board."}
              </p>
              <div className="mt-auto grid grid-cols-2 gap-3 pt-12">
                {[
                  [bnDigits("01", lang), bn ? "Email-এ Code" : "Code by email"],
                  [bnDigits("02", lang), bn ? "নতুন Password" : "New password"],
                ].map(([num, label]) => (
                  <div
                    key={num}
                    className="rounded-3xl border border-white/15 bg-white/5 p-4 text-center backdrop-blur"
                  >
                    <p className="display text-2xl text-volt-400">{num}</p>
                    <p className="mt-1 text-[11px] font-bold uppercase tracking-widest text-cream-100/70">
                      {label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-10 lg:p-12">
            {done ? (
              <div className="animate-fade-up">
                <p className="sticker bg-volt-400 text-ink-900">
                  ✓ {bn ? "হয়ে গেছে" : "Done"}
                </p>
                <h2 className="headline mt-4 text-4xl text-ink-900">
                  {bn ? "Password বদলে গেছে" : "Password changed"}
                </h2>
                <p className="mt-3 text-sm font-semibold leading-relaxed text-ink-900/65">
                  {bn
                    ? "এখন নতুন Password দিয়ে Login করুন।"
                    : "Now log in with your new password."}
                </p>
                <Link
                  href="/login"
                  className="grad-btn mt-7 block w-full rounded-full py-3.5 text-center text-base font-bold tracking-wide"
                >
                  {bn ? "Login করুন" : "Log in"} →
                </Link>
              </div>
            ) : (
              <>
                <p className="sticker bg-ink-900 text-volt-300">
                  ●{" "}
                  {bn
                    ? `ধাপ ${bnDigits(step, lang)} / ${bnDigits(2, lang)}`
                    : `Step ${step} / 2`}
                </p>
                <h2 className="headline mt-4 text-4xl text-ink-900">
                  {step === 1
                    ? bn
                      ? "Email দিন"
                      : "Your email"
                    : bn
                      ? "Code ও নতুন Password"
                      : "Code & new password"}
                </h2>
                <p className="mt-2 text-sm font-semibold text-ink-900/60">
                  {step === 1
                    ? bn
                      ? "Account খোলার সময় যে Email ব্যবহার করেছেন সেটা দিন।"
                      : "Use the email you signed up with."
                    : bn
                      ? "Email-এ পাঠানো Code আর নতুন Password বসান।"
                      : "Enter the code from your email and a new password."}
                </p>
                {notice && (
                  <p className="mt-5 rounded-2xl border border-volt-500/50 bg-volt-400/15 px-4 py-3 text-sm font-bold text-ink-800">
                    {notice}
                  </p>
                )}
                {error && (
                  <p
                    role="alert"
                    className="mt-5 rounded-2xl border border-red-300 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-700"
                  >
                    {error}
                  </p>
                )}

                {step === 1 ? (
                  <form onSubmit={sendCode} className="mt-7 grid w-full gap-4">
                    <div className="w-full">
                      <label htmlFor="forgot-email" className="field-label">
                        Email
                      </label>
                      <input
                        id="forgot-email"
                        type="email"
                        autoComplete="email"
                        required
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="field"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="grad-btn w-full rounded-full py-3.5 text-base font-bold tracking-wide disabled:cursor-not-allowed"
                    >
                      {busy ? "..." : `${bn ? "Code পাঠান" : "Send code"} →`}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={reset} className="mt-7 grid w-full gap-4">
                    <div className="w-full">
                      <label htmlFor="forgot-code" className="field-label">
                        {bn ? "৬ ডিজিটের Code" : "6-digit code"}
                      </label>
                      <input
                        id="forgot-code"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        required
                        maxLength={6}
                        placeholder={bnDigits("123456", lang)}
                        value={code}
                        onChange={(e) =>
                          setCode(
                            e.target.value
                              .replace(/[০-৯]/g, (d) =>
                                String("০১২৩৪৫৬৭৮৯".indexOf(d)),
                              )
                              .replace(/\D/g, "")
                              .slice(0, 6),
                          )
                        }
                        className="field text-center text-xl font-bold tracking-[0.14em]"
                      />
                    </div>
                    <div className="w-full">
                      <label
                        htmlFor="forgot-new-password"
                        className="field-label"
                      >
                        {bn
                          ? "নতুন Password (কমপক্ষে ৮ অক্ষর)"
                          : "New password (at least 8 characters)"}
                      </label>
                      <div className="relative w-full">
                        <input
                          id="forgot-new-password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="new-password"
                          required
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="field pr-12"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-sm font-bold text-ink-900/55 transition hover:bg-volt-400/25 hover:text-ink-900"
                        >
                          {showPassword ? "🙈" : "👁"}
                        </button>
                      </div>
                    </div>
                    <div className="w-full">
                      <label
                        htmlFor="forgot-confirm-password"
                        className="field-label"
                      >
                        {bn
                          ? "নতুন Password আবার লিখুন"
                          : "Repeat new password"}
                      </label>
                      <input
                        id="forgot-confirm-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="field"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="grad-btn w-full rounded-full py-3.5 text-base font-bold tracking-wide disabled:cursor-not-allowed"
                    >
                      {busy
                        ? "..."
                        : `${bn ? "Password বদলান" : "Reset password"} →`}
                    </button>
                    <div className="flex flex-wrap items-center justify-between gap-3 text-sm font-bold">
                      <button
                        type="button"
                        onClick={() => {
                          setStep(1);
                          setError("");
                          setNotice("");
                        }}
                        className="text-ink-900/60 underline decoration-volt-500 decoration-4 underline-offset-4 transition hover:text-ember-500"
                      >
                        {bn
                          ? "← অন্য Email ব্যবহার করুন"
                          : "← Use another email"}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => sendCode(null)}
                        className="rounded-full border border-ink-900/20 bg-cream-50 px-4 py-2 text-ink-900 transition enabled:hover:border-ink-900 disabled:opacity-50"
                      >
                        {bn ? "আবার Code পাঠান" : "Resend code"}
                      </button>
                    </div>
                  </form>
                )}
                <p className="mt-6 text-center text-sm text-ink-900/65">
                  {bn ? "Password মনে পড়েছে?" : "Remembered it?"}{" "}
                  <Link
                    className="font-bold text-ink-900 underline decoration-volt-500 decoration-4 underline-offset-4 hover:text-ember-500"
                    href="/login"
                  >
                    {bn ? "Login করুন" : "Log in"}
                  </Link>
                </p>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
