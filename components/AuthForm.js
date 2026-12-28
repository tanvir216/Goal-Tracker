"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import TopBar from "./TopBar";
import Logo from "./Logo";
import GoogleButton from "./GoogleButton";
import OtpForm from "./OtpForm";
import { useLang } from "./Providers";
import { t } from "@/lib/i18n";
import { bnDigits } from "@/lib/stats";

function EyeIcon({ open }) {
  if (open) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <line x1="2" x2="22" y1="2" y2="22" />
    </svg>
  );
}

export default function AuthForm({ mode }) {
  const isSignup = mode === "signup";
  const { lang } = useLang();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [otp, setOtp] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await fetch(isSignup ? "/api/auth/signup" : "/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    }).catch(() => null);
    const data = r ? await r.json().catch(() => ({})) : {};
    if (!r) {
      setBusy(false);
      setError(lang === "bn" ? "Internet সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।" : "Network problem. Please try again.");
      return;
    }
    setBusy(false);
    if (data.needsVerification) {
      setOtp({ email: data.email || form.email.trim().toLowerCase(), wait: data.resendWait ?? 60, mailSent: data.mailSent !== false });
      return;
    }
    if (!r.ok) {
      setError(data.error || "Something went wrong.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  const checkpoints = lang === "bn"
    ? [["01", "Goal Fixed"], ["02", "প্রতিদিন টিক"], ["03", "চূড়া জয়"]]
    : [["01", "Fix the goal"], ["02", "Tick daily"], ["03", "Take the summit"]];

  return (
    <div className="min-h-screen bg-cream-100">
      <TopBar />
      <main className="mx-auto w-full max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:pt-14">
        <section className="animate-fade-up grid overflow-hidden rounded-[2.5rem] border border-ink-900/10 bg-cream-50 shadow-[0_34px_70px_-30px_rgba(59,36,21,0.60)] lg:grid-cols-2">
          <div className="pitch-art relative p-8 text-white sm:p-12">
            <div className="relative flex h-full flex-col">
              <Link href="/" aria-label="Goal Tracker home" className="flex w-fit cursor-pointer items-center gap-3 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-volt-400"><Logo size={52} /><span className="leading-tight"><span className="display block text-xl text-white">Goal <span className="text-volt-400">Tracker</span></span><span className="text-[11px] font-bold uppercase tracking-[0.14em] text-cream-100/50">{lang === "bn" ? "প্রতিদিন এক ধাপ" : "Every day · One step"}</span></span></Link>
              <h1 className="headline mt-8 text-5xl text-white sm:text-6xl">
                {isSignup
                  ? (lang === "bn" ? <>নতুন<br /><span className="volt">অভিযান</span><br />শুরু।</> : <>Start the<br /><span className="volt">climb.</span></>)
                  : (lang === "bn" ? <>আবার<br /><span className="volt">Board-এ</span><br />ফিরুন।</> : <>Back to<br /><span className="volt">the board.</span></>)}
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-cream-100/80">
                {t(lang, "guestNote")}{" "}
                {lang === "bn"
                  ? "IELTS, University পরীক্ষা, নতুন Skill, Fitness — যেকোনো নির্দিষ্ট Goal Day by Day Track করুন।"
                  : "IELTS, university exams, a new skill, fitness — track any fixed goal day by day."}
              </p>
              <div className="mt-auto grid grid-cols-3 gap-3 pt-12">
                {checkpoints.map(([num, label]) => (
                  <div key={num} className="rounded-3xl border border-white/15 bg-white/5 p-4 text-center backdrop-blur transition duration-300 hover:-translate-y-1 hover:border-volt-400/50 hover:bg-white/10">
                    <p className="display text-2xl text-volt-400">{bnDigits(num, lang)}</p>
                    <p className="mt-1 text-[11px] font-bold uppercase tracking-widest text-cream-100/70">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-10 lg:p-12">
            {otp ? (
              <OtpForm
                email={otp.email}
                initialWait={otp.wait}
                mailSent={otp.mailSent}
                backLabel={otp.source === "google" ? (lang === "bn" ? "← ফিরে যান" : "← Back") : undefined}
                onBack={() => { setOtp(null); setError(""); }}
                onVerified={() => { router.push("/dashboard"); router.refresh(); }}
              />
            ) : (
              <>
            <p className="sticker bg-ink-900 text-volt-300">● {isSignup ? (lang === "bn" ? "নতুন অভিযান শুরু" : "Start the expedition") : (lang === "bn" ? "আবার স্বাগতম" : "Welcome back")}</p>
            <h2 className="headline mt-4 text-4xl text-ink-900">
              {isSignup ? t(lang, "signup") : (lang === "bn" ? "Welcome back" : "Welcome back")}
            </h2>
            <p className="mt-2 text-sm font-semibold text-ink-900/60">
              {isSignup
                  ? (lang === "bn" ? "Account খুললে Email-এ ৬ ডিজিটের Code যাবে, সেটা বসালেই Account তৈরি।" : "We email you a 6-digit code to verify your address.")
                  : (lang === "bn" ? "Login করে আপনার Goal আর Dashboard দেখুন।" : "Log in to see your goals and dashboard.")}
            </p>
            <div className="mt-7">
              <GoogleButton onNeedsVerification={(info) => { setError(""); setOtp({ ...info, source: "google" }); }} />
              <p className="mt-3 text-center text-xs font-bold leading-relaxed text-ink-900/55">
                {lang === "bn"
                  ? "Google দিয়ে প্রথমবার ঢুকলে আপনার Gmail-এ ৬ ডিজিটের Code যাবে। একবার যাচাই হলেই পরের বার সরাসরি ঢুকতে পারবেন।"
                  : "First time with Google, we email a 6-digit code to your Gmail. After that, you go straight in."}
              </p>
            </div>
            <div className="my-5 flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-ink-900/45">
              <span className="h-px flex-1 bg-ink-900/15" />
              {t(lang, "or")}
              <span className="h-px flex-1 bg-ink-900/15" />
            </div>
            <form onSubmit={submit} className="grid w-full gap-4">
              {isSignup && (
                <div className="w-full">
                  <label htmlFor="auth-name" className="field-label">{t(lang, "name")}</label>
                  <input id="auth-name" type="text" autoComplete="name" required placeholder={lang === "bn" ? "আপনার নাম" : "Your name"} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="field" />
                </div>
              )}
              <div className="w-full">
                <label htmlFor="auth-email" className="field-label">{t(lang, "email")}</label>
                <input id="auth-email" type="email" autoComplete="email" required placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="field" />
              </div>
              <div className="w-full">
                <label htmlFor="auth-password" className="field-label">{t(lang, "password")}</label>
                <div className="relative w-full">
                  <input id="auth-password" type={showPassword ? "text" : "password"} autoComplete={isSignup ? "new-password" : "current-password"} required placeholder={isSignup ? (lang === "bn" ? "কমপক্ষে ৮ অক্ষরের Password" : "Password (at least 8 characters)") : (lang === "bn" ? "আপনার Password" : "Your password")} minLength={isSignup ? 8 : undefined} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="field pr-12" />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"} title={showPassword ? "Hide password" : "Show password"} className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-ink-900/55 transition hover:bg-volt-400/25 hover:text-ink-900 focus:outline-none focus:ring-2 focus:ring-volt-400">
                    <EyeIcon open={showPassword} />
                  </button>
                </div>
              </div>
              {error && (
                <p role="alert" className="w-full rounded-2xl border border-red-300 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-700">{error}</p>
              )}
              {!isSignup && (
                <p className="text-right text-sm">
                  <Link href="/forgot-password" className="font-bold text-ink-900 underline decoration-volt-500 decoration-4 underline-offset-4 hover:text-ember-500">
                    {lang === "bn" ? "Password ভুলে গেছেন?" : "Forgot your password?"}
                  </Link>
                </p>
              )}
              <button type="submit" disabled={busy} className="grad-btn w-full rounded-full py-3.5 text-base font-bold tracking-wide disabled:cursor-not-allowed">
                {busy ? "..." : `${isSignup ? t(lang, "signup") : t(lang, "login")} →`}
              </button>
            </form>
            <p className="mt-5 text-center text-sm text-ink-900/65">
              {isSignup ? t(lang, "haveAccount") : t(lang, "noAccount")}{" "}
              <Link className="font-bold text-ink-900 underline decoration-volt-500 decoration-4 underline-offset-4 hover:text-ember-500" href={isSignup ? "/login" : "/signup"}>
                {isSignup ? t(lang, "login") : t(lang, "signup")}
              </Link>
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-2">
              {[`📅 ${t(lang, "daily")}`, `📊 ${t(lang, "weekly")}`, `🔒 ${t(lang, "safe")}`].map((chip) => (
                <span key={chip} className="rounded-full bg-ink-900/5 px-3.5 py-1.5 text-xs font-bold text-ink-900/70 transition hover:bg-volt-400/30 hover:text-ink-900">{chip}</span>
              ))}
            </div>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
