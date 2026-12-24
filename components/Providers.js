"use client";
import { HeroUIProvider } from "@heroui/react";
import { createContext, useContext, useEffect, useState } from "react";

const LangCtx = createContext({ lang: "bn", setLang: () => {} });
export const useLang = () => useContext(LangCtx);

export default function Providers({ children }) {
  const [lang, setLangState] = useState("bn");
  useEffect(() => {
    const saved = localStorage.getItem("goal-tracker-lang");
    if (saved === "en" || saved === "bn") setLangState(saved);
  }, []);
  const setLang = (l) => { setLangState(l); localStorage.setItem("goal-tracker-lang", l); };
  return (
    <HeroUIProvider>
      <LangCtx.Provider value={{ lang, setLang }}>{children}</LangCtx.Provider>
    </HeroUIProvider>
  );
}
