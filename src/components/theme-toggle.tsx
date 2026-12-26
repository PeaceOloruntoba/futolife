"use client";

import { useSyncExternalStore } from "react";

type Theme = "light" | "dark";
const eventName = "futolife:theme-change";

function subscribe(callback: () => void) {
  window.addEventListener(eventName, callback);
  return () => window.removeEventListener(eventName, callback);
}

function getTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem("futolife:theme", theme); } catch { /* Storage may be unavailable. */ }
  window.dispatchEvent(new Event(eventName));
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getTheme, () => "light" as const);
  return (
    <fieldset className="theme-toggle">
      <legend>Appearance</legend>
      {(["light", "dark"] as const).map((option) => (
        <button key={option} type="button" aria-pressed={theme === option} onClick={() => setTheme(option)}>
          {option === "light" ? "Light" : "Dark"}
        </button>
      ))}
    </fieldset>
  );
}
