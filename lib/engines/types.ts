export type EngineStats = { score: number; level: number; lives?: number }; // Tetris no tiene vidas

export type EngineCallbacks = {
  onStats: (stats: EngineStats) => void;
  onGameOver: (score: number) => void;
};

export type GameEngine = {
  pause: () => void;
  resume: () => void;
  restart: () => void; // partida nueva, sin pausa
  destroy: () => void; // detiene el bucle y quita los listeners
  setSkin?: (id: string) => void; // cambia el aspecto y redibuja, también en pausa
};

export type CreateEngine = (
  canvas: HTMLCanvasElement,
  callbacks: EngineCallbacks,
) => GameEngine;

// Cada juego declara el tamaño de su canvas.
export type EngineDefinition = {
  create: CreateEngine;
  width: number;
  height: number;
  lives?: number; // vidas con las que empieza la barra; sin valor, el juego no tiene vidas
  skins?: { id: string; name: string }[]; // sin valor, la barra no tiene botón de skin
  defaultSkin?: string;
};
