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
  },
  caida: {
    create: createTetris,
    width: 800,
    height: 600,
    skins: TETRIS_SKINS,
    defaultSkin: "clasico",
  },
  "bloque-buster": {
    create: createArkanoid,
    width: 800,
    height: 600,
    lives: 3,
    skins: ARKANOID_SKINS,
    defaultSkin: "clasico",
  },
  serpentina: {
    create: createSnake,
    width: 800,
    height: 600,
    skins: SNAKE_SKINS,
    defaultSkin: "clasico",
  }, // sin vidas
};
