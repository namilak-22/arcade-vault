import { useSyncExternalStore } from "react";

export type User = { name: string };

const KEY = "av_user";
const listeners = new Set<() => void>();

// Valor en memoria cuando localStorage no deja escribir; undefined = usar localStorage.
let fallback: string | null | undefined;
let cachedRaw: string | null = null;
let cachedUser: User | null = null;

function readRaw(): string | null {
  if (fallback !== undefined) return fallback;
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

// Devuelve la misma referencia mientras no cambie el texto guardado.
function getSnapshot(): User | null {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cachedUser = JSON.parse(raw ?? "null");
    } catch {
      cachedUser = null;
    }
  }
  return cachedUser;
}

function getServerSnapshot(): User | null {
  return null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function write(raw: string | null) {
  try {
    if (raw === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, raw);
    fallback = undefined;
  } catch {
    fallback = raw;
  }
  listeners.forEach((listener) => listener());
}

export function useUser(): User | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function signIn(user: User) {
  write(JSON.stringify(user));
}

export function signOut() {
  write(null);
}
