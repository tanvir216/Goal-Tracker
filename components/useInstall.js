"use client";
import { useEffect, useState } from "react";

let deferredPrompt = null;
let installed = false;
let started = false;
const listeners = new Set();

function snapshot() {
  const standalone = typeof window !== "undefined" && (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
  const isIos = typeof window !== "undefined" &&
    /iphone|ipad|ipod/i.test(window.navigator.userAgent) &&
    /safari/i.test(window.navigator.userAgent) &&
    !/crios|fxios/i.test(window.navigator.userAgent);
  return {
    canInstall: Boolean(deferredPrompt),
    installed: installed || standalone,
    standalone,
    isIos,
  };
}

function emit() {
  const state = snapshot();
  listeners.forEach((listener) => listener(state));
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installed = true;
    emit();
  });
}

export function useInstall() {
  const [state, setState] = useState({ canInstall: false, installed: false, standalone: false, isIos: false });
  useEffect(() => {
    start();
    setState(snapshot());
    listeners.add(setState);
    return () => listeners.delete(setState);
  }, []);
  async function install() {
    if (!deferredPrompt) return "unavailable";
    const prompt = deferredPrompt;
    deferredPrompt = null;
    emit();
    prompt.prompt();
    const choice = await prompt.userChoice.catch(() => null);
    if (choice && choice.outcome === "accepted") {
      installed = true;
      emit();
      return "accepted";
    }
    return "dismissed";
  }
  return { ...state, install };
}
