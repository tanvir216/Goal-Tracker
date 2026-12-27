"use client";
import { HeroUIProvider } from "@heroui/react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

const LangCtx = createContext({ lang: "bn", setLang: () => {}, theme: "light", setTheme: () => {} });
export const useLang = () => useContext(LangCtx);

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.style.colorScheme = theme;
}

export default function Providers({ children }) {
  const [lang, setLangState] = useState("bn");
  const [theme, setThemeState] = useState("light");
  useEffect(() => {
    const savedLang = localStorage.getItem("goal-tracker-lang");
    if (savedLang === "en" || savedLang === "bn") setLangState(savedLang);
    const savedTheme = localStorage.getItem("goal-tracker-theme");
    if (savedTheme === "dark" || savedTheme === "light") setThemeState(savedTheme);
  }, []);
  const hydrated = useRef(false);
  useEffect(() => {
    if (!hydrated.current) return;
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    if (!hydrated.current) { hydrated.current = true; return; }
    applyTheme(theme);
  }, [theme]);
  const setLang = useCallback((l) => {
    if (l !== "bn" && l !== "en") return;
    setLangState(l);
    try { localStorage.setItem("goal-tracker-lang", l); } catch {}
  }, []);
  const setTheme = useCallback((next) => {
    const value = typeof next === "function" ? next(theme) : next;
    if (value !== "light" && value !== "dark") return;
    setThemeState(value);
    applyTheme(value);
    try { localStorage.setItem("goal-tracker-theme", value); } catch {}
  }, [theme]);
  return (
    <HeroUIProvider>
      <LangCtx.Provider value={{ lang, setLang, theme, setTheme }}>{children}</LangCtx.Provider>
    </HeroUIProvider>
  );
}
