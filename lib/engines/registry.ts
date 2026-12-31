import { createArkanoid } from "./arkanoid";
import { createAsteroids } from "./asteroids";
import { createSnake } from "./snake";
import { createTetris, TETRIS_SKINS } from "./tetris";
import type { EngineDefinition } from "./types";

// Un juego es jugable si su id está aquí.
export const ENGINES: Partial<Record<string, EngineDefinition>> = {
  rocas: {
    create: createAsteroids,
    width: 800,
    height: 600,
    lives: 3,
  },
  caida: {
    create: createTetris,
    width: 800,
    height: 600,
    skins: TETRIS_SKINS,
    defaultSkin: "neon",
  },
  "bloque-buster": {
    create: createArkanoid,
    width: 800,
    height: 600,
    lives: 3,
  },
  serpentina: { create: createSnake, width: 800, height: 600 }, // sin vidas
};
