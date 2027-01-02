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
      dpad: { up: "ArrowUp", left: "ArrowLeft", right: "ArrowRight" },
      diagonals: true, // girar y empujar con el mismo pulgar
      a: { code: "Space", label: "FUEGO" },
      b: { code: "KeyB", label: "NOVA" },
    },
  },
  caida: {
    create: createTetris,
    width: 800,
    height: 600,
    skins: TETRIS_SKINS,
    defaultSkin: "clasico",
    touch: {
      // Sin arriba: rotar es A.
      dpad: { down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" },
      repeat: true,
      a: { code: "ArrowUp", label: "GIRAR" },
      b: { code: "Space", label: "CAER" },
    },
  },
  "bloque-buster": {
    create: createArkanoid,
    width: 800,
    height: 600,
    lives: 3,
    skins: ARKANOID_SKINS,
    defaultSkin: "clasico",
    touch: {
      dpad: { left: "ArrowLeft", right: "ArrowRight" },
      a: { code: "Space", label: "SACAR" },
    },
  },
  serpentina: {
    create: createSnake,
    width: 800,
    height: 600,
    skins: SNAKE_SKINS,
    defaultSkin: "clasico",
    touch: {
      dpad: {
        up: "ArrowUp",
        down: "ArrowDown",
        left: "ArrowLeft",
        right: "ArrowRight",
      },
    },
  }, // sin vidas
};
