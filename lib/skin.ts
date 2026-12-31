import { useSyncExternalStore } from "react";

// Skin elegida en cada juego. El servidor y el primer render no la conocen.
const listeners = new Set<() => void>();
// Valores en memoria cuando localStorage no deja escribir.
const fallback = new Map<string, string>();

const keyFor = (gameId: string) => `av_${gameId}_skin`;

function read(gameId: string): string | null {
  const kept = fallback.get(gameId);
  if (kept !== undefined) return kept;
  try {
    return localStorage.getItem(keyFor(gameId));
  } catch {
    return null;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useStoredSkin(gameId: string): string | null {
  return useSyncExternalStore(
    subscribe,
    () => read(gameId),
    () => null,
  );
}

export function storeSkin(gameId: string, skinId: string) {
  try {
    localStorage.setItem(keyFor(gameId), skinId);
    fallback.delete(gameId);
  } catch {
    fallback.set(gameId, skinId);
  }
  listeners.forEach((listener) => listener());
}
