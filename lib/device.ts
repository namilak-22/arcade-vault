import { useSyncExternalStore } from "react";

// Pantallas táctiles: sin puntero fino ni hover.
const TOUCH_QUERY = "(hover: none) and (pointer: coarse)";
// Táctil en horizontal y con poco alto: el juego y los controles no caben.
const LANDSCAPE_QUERY = `${TOUCH_QUERY} and (orientation: landscape) and (max-height: 499.98px)`;

function mediaQueryStore(media: string) {
  return {
    subscribe(listener: () => void) {
      const query = window.matchMedia(media);
      query.addEventListener("change", listener);
      return () => query.removeEventListener("change", listener);
    },
    matches: () => window.matchMedia(media).matches,
  };
}

const touch = mediaQueryStore(TOUCH_QUERY);
const landscape = mediaQueryStore(LANDSCAPE_QUERY);
const no = () => false;

// El servidor y el primer render asumen que hay teclado.
export function useIsTouch(): boolean {
  return useSyncExternalStore(touch.subscribe, touch.matches, no);
}

export function useIsShortLandscape(): boolean {
  return useSyncExternalStore(landscape.subscribe, landscape.matches, no);
}

const subscribeNever = () => () => {};

function subscribeFullscreen(listener: () => void) {
  document.addEventListener("fullscreenchange", listener);
  return () => document.removeEventListener("fullscreenchange", listener);
}

// false donde el navegador no deja poner la página a pantalla completa (iPhone).
export function useCanFullscreen(): boolean {
  return useSyncExternalStore(
    subscribeNever,
    () => document.fullscreenEnabled,
    no,
  );
}

export function useIsFullscreen(): boolean {
  return useSyncExternalStore(
    subscribeFullscreen,
    () => !!document.fullscreenElement,
    no,
  );
}

// false hasta que React ya usa los valores del navegador.
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
}
