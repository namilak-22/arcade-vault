import { createAsteroids } from "./asteroids";
import type { EngineDefinition } from "./types";

// Un juego es jugable si su id está aquí.
export const ENGINES: Partial<Record<string, EngineDefinition>> = {
  rocas: {
    create: createAsteroids,
    width: 800,
    height: 600,
    livesInCanvas: true,
  },
};
