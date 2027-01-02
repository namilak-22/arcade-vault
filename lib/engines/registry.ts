import { ARKANOID_SKINS, createArkanoid } from "./arkanoid";
import { ASTEROIDS_SKINS, createAsteroids } from "./asteroids";
import { createSnake, SNAKE_SKINS } from "./snake";
import { createTetris, TETRIS_SKINS } from "./tetris";
import type { EngineDefinition } from "./types";

// Un juego es jugable si su id está aquí.
export const ENGINES: Partial<Record<string, EngineDefinition>> = {
  rocas: {
    create: createAsteroids,
    width: 800,
    height: 600,
    lives: 3,
    skins: ASTEROIDS_SKINS,
    defaultSkin: "clasico",
    touch: {
      type: "buttons",
      buttons: [
        { code: "ArrowLeft", label: "◀", side: "left" },
        { code: "ArrowRight", label: "▶", side: "left" },
        { code: "ArrowUp", label: "EMPUJE", side: "right" },
        { code: "Space", label: "FUEGO", side: "right" },
        { code: "KeyB", label: "NOVA", side: "right" },
      ],
    },
  },
  caida: {
    create: createTetris,
    width: 800,
    height: 600,
    skins: TETRIS_SKINS,
    defaultSkin: "clasico",
    touch: {
      type: "buttons",
      buttons: [
        { code: "ArrowLeft", label: "◀", side: "left", repeat: true },
        { code: "ArrowRight", label: "▶", side: "left", repeat: true },
        { code: "ArrowDown", label: "▼", side: "left", repeat: true },
        { code: "ArrowUp", label: "GIRAR", side: "right" },
        { code: "Space", label: "CAER", side: "right" },
      ],
    },
  },
  "bloque-buster": {
    create: createArkanoid,
    width: 800,
    height: 600,
    lives: 3,
    skins: ARKANOID_SKINS,
    defaultSkin: "clasico",
    touch: { type: "drag", tap: "Space" },
  },
  serpentina: {
    create: createSnake,
    width: 800,
    height: 600,
    skins: SNAKE_SKINS,
    defaultSkin: "clasico",
    touch: {
      type: "swipe",
      codes: {
        up: "ArrowUp",
        down: "ArrowDown",
        left: "ArrowLeft",
        right: "ArrowRight",
      },
    },
  }, // sin vidas
};
