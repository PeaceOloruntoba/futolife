"use client";

import { useCallback, useMemo, useSyncExternalStore, type Dispatch, type SetStateAction } from "react";

const changeEvent = "futolife:local-change";
const memory = new Map<string, string>();

function read(key: string) {
  try { return localStorage.getItem(key) ?? memory.get(key) ?? null; }
  catch { return memory.get(key) ?? null; }
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(changeEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(changeEvent, callback);
  };
}

const serverSnapshot = () => null;

// Local prototypes retain changes across navigation until a backend is connected.
export function useLocalState<T>(key: string, initial: T) {
  const snapshot = useSyncExternalStore(subscribe, useCallback(() => read(key), [key]), serverSnapshot);
  const value = useMemo(() => {
    try { return snapshot === null ? initial : JSON.parse(snapshot) as T; }
    catch { return initial; }
  }, [snapshot, initial]);
  const setValue: Dispatch<SetStateAction<T>> = next => {
    let current = initial;
    try { const stored = read(key); if (stored !== null) current = JSON.parse(stored) as T; } catch { /* Use the sample. */ }
    const result = typeof next === "function" ? (next as (previous: T) => T)(current) : next;
    const serialized = JSON.stringify(result);
    memory.set(key, serialized);
    try { localStorage.setItem(key, serialized); } catch { /* Keep the in-memory copy. */ }
    window.dispatchEvent(new Event(changeEvent));
  };
  return [value, setValue] as const;
}
