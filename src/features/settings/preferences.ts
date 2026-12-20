"use client";

import { useMemo, useSyncExternalStore } from "react";

export const defaultPreferences = {
  displayName: "Chinenye Okafor", department: "Computer Science", year: "300 level",
  avatar: "Chinenye", theme: "Light", quality: "Medium", bloom: true, grain: false,
  directional: true, doubleClick: true, tint: false, audio: "88.5 / FUTO FM", volume: 65,
  status: "Only friends", location: "Nobody", chatMessages: true, friendRequests: true,
  classReminders: true, announcements: false,
};

export type Preferences = typeof defaultPreferences;
const key = "futolife:preferences";
const defaultSnapshot = JSON.stringify(defaultPreferences);

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("futolife:preferences-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("futolife:preferences-change", callback);
  };
}

function snapshot() {
  try { return localStorage.getItem(key) ?? defaultSnapshot; } catch { return defaultSnapshot; }
}

export function usePreferences() {
  const stored = useSyncExternalStore(subscribe, snapshot, () => defaultSnapshot);
  return useMemo(() => {
    try { return { ...defaultPreferences, ...JSON.parse(stored) } as Preferences; }
    catch { return { ...defaultPreferences }; }
  }, [stored]);
}

export function savePreferences(preferences: Preferences) {
  try { localStorage.setItem(key, JSON.stringify(preferences)); } catch { /* Storage can be unavailable. */ }
  const theme = preferences.theme === "Dark" ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem("futolife:theme", theme); } catch { /* Storage can be unavailable. */ }
  window.dispatchEvent(new Event("futolife:theme-change"));
  window.dispatchEvent(new Event("futolife:preferences-change"));
}
