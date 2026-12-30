import { useSyncExternalStore } from "react";

// Pantallas táctiles: sin puntero fino ni hover.
const TOUCH_QUERY = "(hover: none) and (pointer: coarse)";

function subscribeTouch(listener: () => void) {
  const query = window.matchMedia(TOUCH_QUERY);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

// El servidor y el primer render asumen que hay teclado.
export function useIsTouch(): boolean {
  return useSyncExternalStore(
    subscribeTouch,
    () => window.matchMedia(TOUCH_QUERY).matches,
    () => false,
  );
}

const subscribeNever = () => () => {};

// false hasta que React ya usa los valores del navegador.
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
}
