"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import TopBar from "./TopBar";
import GoogleButton from "./GoogleButton";
import { useLang } from "./Providers";
import { t } from "@/lib/i18n";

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

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await fetch(isSignup ? "/api/auth/signup" : "/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) {
      setError(data.error || "Something went wrong.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  const checkpoints = lang === "bn"
    ? [["Basecamp", "Goal Fixed করুন"], ["Checkpoint ১", "প্রতিদিন টিক দিন"], ["Checkpoint ২", "সাপ্তাহিক Report দেখুন"], ["Summit 🏔️", "লক্ষ্যে পৌঁছান"]]
    : [["Basecamp", "Fix your goal"], ["Checkpoint 1", "Tick every day"], ["Checkpoint 2", "See the weekly report"], ["Summit 🏔️", "Reach the top"]];

  return (
    <div className="summit-bg relative min-h-screen overflow-hidden">
      <div className="contours pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="grid-lines pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative">
        <TopBar />
        <main className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:pt-16">
          <section className="min-w-0">
            <span className="kicker">
              <span className="pulse-dot h-2 w-2 rounded-full bg-lime-400" />
              {lang === "bn" ? "আপনার Goal-এর Basecamp" : "Basecamp for your goal"}
            </span>
            <h1 className="headline mt-5 text-5xl text-white sm:text-6xl xl:text-7xl">
              {lang === "bn" ? (
                <>প্রতিদিন <span className="lime">এক ধাপ</span>,<br />লক্ষ্য <span className="amber">পাহাড়ের চূড়া</span></>
              ) : (
                <>Climb your<br /><span className="lime">goal,</span> one<br /><span className="outline-text">day</span> at a time</>
              )}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-lime-50/80 sm:text-lg">
              {t(lang, "guestNote")}{" "}
              {lang === "bn"
                ? "IELTS, University পরীক্ষা, নতুন Skill, Fitness — যেকোনো নির্দিষ্ট Goal Day by Day Track করুন।"
                : "IELTS, university exams, a new skill, fitness — track any fixed goal day by day."}
            </p>
            <div className="glass-panel relative mt-9 hidden max-w-xl rounded-[1.8rem] p-6 md:block">
              <svg className="absolute inset-x-6 top-10 h-24 w-[calc(100%-3rem)]" viewBox="0 0 520 110" fill="none" preserveAspectRatio="none" aria-hidden="true">
                <path className="route-line" d="M10 95 C110 30 190 105 270 55 C350 8 430 70 510 18" stroke="#a3e635" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
              <div className="relative grid grid-cols-4 gap-3 pt-16">
                {checkpoints.map(([title, sub], i) => (
                  <div key={title} className="text-center">
                    <span className={`mx-auto grid h-9 w-9 place-items-center rounded-full border-2 font-display text-sm font-black ${i === 3 ? "border-amber-400 bg-amber-400 text-amber-950" : "border-lime-400 bg-[#0b1a2c] text-lime-300"}`}>
                      {i + 1}
                    </span>
                    <p className="mt-2 text-xs font-black uppercase tracking-wide text-white">{title}</p>
                    <p className="mt-0.5 text-xs text-lime-50/70">{sub}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                {[`📅 ${t(lang, "daily")}`, `📊 ${t(lang, "weekly")}`, `🔒 ${t(lang, "safe")}`].map((chip) => (
                  <span key={chip} className="rounded-full border border-lime-300/30 bg-lime-400/10 px-3.5 py-1.5 text-xs font-bold text-lime-100">{chip}</span>
                ))}
              </div>
            </div>
          </section>

          <section className="glass-panel w-full min-w-0 rounded-[2rem] p-6 sm:p-8">
            <p className="text-[11px] font-black uppercase tracking-[0.3em] text-lime-300">
              {isSignup ? (lang === "bn" ? "নতুন অভিযান শুরু" : "Start the expedition") : (lang === "bn" ? "আবার স্বাগতম, পর্বতারোহী" : "Welcome back, climber")}
            </p>
            <h2 className="font-display mt-2 text-3xl font-black uppercase text-white">
              {isSignup ? t(lang, "signup") : t(lang, "login")}
            </h2>
            <div className="mt-6">
              <GoogleButton />
            </div>
            <div className="my-5 flex items-center gap-3 text-xs font-black uppercase tracking-widest text-lime-200/70">
              <span className="h-px flex-1 bg-lime-300/25" />
              {t(lang, "or")}
              <span className="h-px flex-1 bg-lime-300/25" />
            </div>
            <form onSubmit={submit} className="grid w-full gap-4">
              {isSignup && (
                <div className="w-full">
                  <label htmlFor="auth-name" className="field-label">{t(lang, "name")}</label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="field"
                  />
                </div>
              )}
              <div className="w-full">
                <label htmlFor="auth-email" className="field-label">{t(lang, "email")}</label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="field"
                />
              </div>
              <div className="w-full">
                <label htmlFor="auth-password" className="field-label">{t(lang, "password")}</label>
                <div className="relative w-full">
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={isSignup ? "new-password" : "current-password"}
                    required
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="field pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    title={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-lime-200/80 transition hover:bg-lime-400/15 hover:text-lime-300 focus:outline-none focus:ring-2 focus:ring-lime-400/50"
                  >
                    <EyeIcon open={showPassword} />
                  </button>
                </div>
              </div>
              {error && (
                <p className="w-full rounded-2xl border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm font-bold text-red-200">{error}</p>
              )}
              <button
                type="submit"
                disabled={busy}
                className="lime-btn h-13 w-full rounded-2xl py-3.5 font-display text-base font-black uppercase tracking-wide disabled:cursor-not-allowed"
              >
                {busy ? "..." : `${isSignup ? t(lang, "signup") : t(lang, "login")} →`}
              </button>
            </form>
            <p className="mt-5 text-center text-sm text-lime-50/80">
              {isSignup ? t(lang, "haveAccount") : t(lang, "noAccount")}{" "}
              <Link className="font-black text-lime-300 underline decoration-lime-400/50 underline-offset-4 hover:text-lime-200" href={isSignup ? "/login" : "/signup"}>
                {isSignup ? t(lang, "login") : t(lang, "signup")}
              </Link>
            </p>
          </section>
        </main>
      </div>
    </div>
  );
}
