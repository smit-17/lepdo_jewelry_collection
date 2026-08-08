import { useCallback, useEffect, useState } from "react";

const FAVOURITES_KEY = "lepdo:favourites";
const SELECTION_KEY = "lepdo:selection";
const RECENT_KEY = "lepdo:recent-searches";
const THEME_KEY = "lepdo:theme";
const EVENT = "lepdo:storage";

function read(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

function write(key: string, value: string[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new CustomEvent(EVENT, { detail: key }));
}

function useList(key: string) {
  const [items, setItems] = useState<string[]>([]);

  useEffect(() => {
    setItems(read(key));
    const sync = () => setItems(read(key));
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [key]);

  const toggle = useCallback(
    (id: string) => {
      const current = read(key);
      write(key, current.includes(id) ? current.filter((x) => x !== id) : [...current, id]);
    },
    [key],
  );

  const add = useCallback(
    (id: string) => {
      const current = read(key);
      if (!current.includes(id)) write(key, [...current, id]);
    },
    [key],
  );

  const remove = useCallback(
    (id: string) => write(key, read(key).filter((x) => x !== id)),
    [key],
  );

  const clear = useCallback(() => write(key, []), [key]);
  const has = useCallback((id: string) => items.includes(id), [items]);

  return { items, toggle, add, remove, clear, has, count: items.length };
}

export const useFavourites = () => useList(FAVOURITES_KEY);
export const useSelection = () => useList(SELECTION_KEY);

export function useRecentSearches() {
  const { items, clear } = useList(RECENT_KEY);
  const push = useCallback((term: string) => {
    const value = term.trim();
    if (!value) return;
    const current = read(RECENT_KEY).filter((x) => x.toLowerCase() !== value.toLowerCase());
    write(RECENT_KEY, [value, ...current].slice(0, 6));
  }, []);
  return { items, push, clear };
}

export function useTheme() {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const stored = window.localStorage.getItem(THEME_KEY);
    const next = stored === "dark" ? "dark" : "light";
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
  }, []);

  const toggle = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      window.localStorage.setItem(THEME_KEY, next);
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  }, []);

  return { theme, toggle };
}

export function useDebounced<T>(value: T, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function useHydrated() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}
