import { useEffect, useState, useSyncExternalStore } from "react";



const PREFIX = "pgrowth:";
const listeners = new Map<string, Set<() => void>>();

function emit(key: string) {
  listeners.get(key)?.forEach((l) => l());
}

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  localStorage.setItem(PREFIX + key, JSON.stringify(value));
  emit(key);
}

export function useStore<T>(key: string, fallback: T): [T, (next: T | ((prev: T) => T)) => void] {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const subscribe = (cb: () => void) => {
    if (!listeners.has(key)) listeners.set(key, new Set());
    listeners.get(key)!.add(cb);
    const onStorage = (e: StorageEvent) => { if (e.key === PREFIX + key) cb(); };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.get(key)!.delete(cb);
      window.removeEventListener("storage", onStorage);
    };
  };
  const getSnapshot = () => {
    const raw = typeof window !== "undefined" ? localStorage.getItem(PREFIX + key) : null;
    return raw ?? "__EMPTY__";
  };
  useSyncExternalStore(subscribe, getSnapshot, () => "__EMPTY__");
  const value = mounted ? read<T>(key, fallback) : fallback;
  const setter = (next: T | ((prev: T) => T)) => {
    const nextValue =
      typeof next === "function" ? (next as (p: T) => T)(read<T>(key, fallback)) : next;
    write(key, nextValue);
  };
  return [value, setter];
}

export function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export function readAll<T>(key: string, fallback: T): T {
  return read(key, fallback);
}
