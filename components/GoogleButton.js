"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "./Providers";

export default function GoogleButton({ onNeedsVerification }) {
  const ref = useRef(null);
  const router = useRouter();
  const { lang } = useLang();
  const [msg, setMsg] = useState("");
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId || clientId.includes("your-google")) return;
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      window.google?.accounts.id.initialize({
        client_id: clientId,
        callback: async (res) => {
          const r = await fetch("/api/auth/google", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ credential: res.credential }),
          });
          const data = await r.json().catch(() => ({}));
          if (data.needsVerification) {
            if (onNeedsVerification) {
              onNeedsVerification({
                email: data.email || "",
                wait: data.resendWait ?? 60,
                mailSent: data.mailSent !== false,
              });
            } else {
              setMsg(lang === "bn"
                ? "আপনার Gmail-এ ৬ ডিজিটের Code পাঠানো হয়েছে। Code বসিয়ে যাচাই করুন।"
                : "We sent a 6-digit code to your Gmail. Enter it to verify.");
            }
            return;
          }
          if (!r.ok) {
            setMsg(data.error || (lang === "bn" ? "Google দিয়ে Login করা যায়নি। আবার চেষ্টা করুন।" : "Google sign-in failed. Please try again."));
            return;
          }
          router.push("/dashboard"); router.refresh();
        },
      });
      if (ref.current) {
        const w = Math.min(400, Math.max(240, ref.current.parentElement?.clientWidth || 320));
        window.google?.accounts.id.renderButton(ref.current, { theme: "outline", size: "large", width: w, text: "signin_with", shape: "pill" });
      }
    };
    document.body.appendChild(script);
    return () => { script.remove(); };
  }, [clientId, router, lang, onNeedsVerification]);

  if (!clientId || clientId.includes("your-google")) {
    return (
      <div className="w-full rounded-2xl border border-volt-500/50 bg-volt-400/20 px-4 py-3 text-center text-sm font-semibold text-ink-800">
        {lang === "bn"
          ? "Google Sign-In চালু করতে .env.local-এ NEXT_PUBLIC_GOOGLE_CLIENT_ID বসান (SETUP-BN.md দেখুন)। Email দিয়ে এখনই Login করা যাবে।"
          : "Add NEXT_PUBLIC_GOOGLE_CLIENT_ID in .env.local to enable Google sign-in (see SETUP-BN.md). Email login works now."}
      </div>
    );
  }
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <div ref={ref} className="flex w-full justify-center overflow-hidden" />
      {msg && <p role="alert" className="text-sm font-semibold text-red-600">{msg}</p>}
    </div>
  );
}
