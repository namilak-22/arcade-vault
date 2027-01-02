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
  press: (code: string, repeat?: boolean) => void; // igual que un keydown
  release: (code: string) => void; // igual que un keyup
};

export type CreateEngine = (
  canvas: HTMLCanvasElement,
  callbacks: EngineCallbacks,
  options?: { touch: boolean }, // solo cambia los textos del canvas
) => GameEngine;

export type TouchAction = {
  code: string; // el mismo KeyboardEvent.code que usa el motor
  label: string; // la acción, bajo la letra; hasta 6 caracteres
};

// El mando es igual en todos los juegos: cada uno solo dice qué envía cada control.
export type TouchControls = {
  dpad: { up?: string; down?: string; left?: string; right?: string }; // sin valor, apagada
  diagonals?: boolean; // dos direcciones a la vez; sin él, manda el eje dominante
  repeat?: boolean; // la cruceta repite mientras se mantiene
  a?: TouchAction; // sin valor, el botón se ve apagado
  b?: TouchAction;
};

// Cada juego declara el tamaño de su canvas.
export type EngineDefinition = {
  create: CreateEngine;
  width: number;
  height: number;
  lives?: number; // vidas con las que empieza la barra; sin valor, el juego no tiene vidas
  skins?: { id: string; name: string }[]; // sin valor, la barra no tiene botón de skin
  defaultSkin?: string;
  touch: TouchControls; // controles en pantallas táctiles
};
