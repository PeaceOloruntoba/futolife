"use client";

import { useMemo, useSyncExternalStore } from "react";

export const defaultPreferences = {
  displayName: "Chinenye Okafor", department: "Computer Science", year: "300 level",
  memberType: "student", alumniSet: "", bio: "", hometown: "", interests: "", socialLink: "",
  avatar: "Chinenye", theme: "Light", quality: "Medium", bloom: true, grain: false,
  directional: true, doubleClick: true, tint: false, audio: "88.5 / FUTO FM", volume: 65,
  status: "Only friends", location: "Nobody", chatMessages: true, friendRequests: true,
  classReminders: true, announcements: false,
};

export type Preferences = typeof defaultPreferences;

// Translate the display labels to the existing profile columns during integration.
export function profileFields(value: Preferences) {
  const year = Number.parseInt(value.year, 10) / 100;
  return {
    display_name: value.displayName.trim(), department: value.department.trim() || null,
    member_type: value.memberType, year_of_study: value.memberType === "student" && year >= 1 && year <= 7 ? year : null,
    alumni_set: value.memberType === "alumni" ? value.alumniSet || null : null,
    bio: value.bio || null, hometown: value.hometown || null, interests: value.interests || null,
    social_link: value.socialLink || null,
  };
}

export function validateProfile(value: Preferences) {
  if (value.displayName.trim().length < 2 || value.displayName.trim().length > 48) return "Display name must be 2–48 characters.";
  if (value.memberType === "alumni" && value.alumniSet && !/^\d{2}\/\d{2}$/.test(value.alumniSet)) return "Use the alumni set format 24/25.";
  if (value.socialLink && !/^https:\/\/\S+$/.test(value.socialLink)) return "Enter a social link starting with https://.";
  return "";
}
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
