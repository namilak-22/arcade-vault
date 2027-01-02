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
  press?: (code: string, repeat?: boolean) => void; // igual que un keydown
  release?: (code: string) => void; // igual que un keyup
  aim?: (x: number) => void; // posición horizontal, en coordenadas del canvas
};

export type CreateEngine = (
  canvas: HTMLCanvasElement,
  callbacks: EngineCallbacks,
  options?: { touch: boolean }, // solo cambia los textos del canvas
) => GameEngine;

export type TouchButton = {
  code: string; // el mismo KeyboardEvent.code que usa el motor
  label: string; // lo que se ve y lee el lector de pantalla
  side: "left" | "right";
  repeat?: boolean; // repite mientras se mantiene
};

export type TouchControls =
  | { type: "buttons"; buttons: TouchButton[] }
  | { type: "drag"; tap: string } // code que envía un toque
  | {
      type: "swipe"; // code que envía cada dirección
      codes: { up: string; down: string; left: string; right: string };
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
