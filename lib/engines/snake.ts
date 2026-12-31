// SERPENTINA: un Snake de teclado. Sus reglas están en specs/10-juego-serpentina.md.

import { FRUIT_SPRITES, type Frame } from "./snake-sprites";

// ── Tablero y lienzo ──────────────────────────────────────────────────────────
// Los bordes del canvas son las paredes.
const COLS = 20;
const ROWS = 15;
const CELL = 40;
const W = COLS * CELL; // 800
const H = ROWS * CELL; // 600
const ASSETS = "/assets/serpentina";

// ── Reglas ────────────────────────────────────────────────────────────────────
// Posición de partida: horizontal, mirando a la derecha.
const START_ROW = 7;
const START_HEAD_COL = 9;
const START_LENGTH = 3;

const POINTS_PER_FRUIT = 10;
const FRUITS_PER_LEVEL = 5;
const BASE_SPEED = 7; // casillas por segundo en el nivel 1
const MAX_SPEED = 16;
const MAX_PENDING_TURNS = 2;

// ── Entrada ───────────────────────────────────────────────────────────────────
type Direction = "up" | "down" | "left" | "right";

const KEY_DIRECTIONS: Partial<Record<string, Direction>> = {
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
};

// ── Dibujo ────────────────────────────────────────────────────────────────────
const FRUIT_SCALE = 0.2;
const FRUITS = Object.values(FRUIT_SPRITES);

const BACKGROUND_COLOR = "#0a0a0f";
const GRID_COLOR = "rgba(0, 255, 136, 0.08)";
const SNAKE_COLOR = "#00ff88"; // también la pared y el resplandor
const HEAD_COLOR = "#b6ffda";
const EYE_COLOR = BACKGROUND_COLOR;

// Tiempo máximo por cuadro (s), para evitar saltos grandes.
const MAX_FRAME_TIME = 1 / 30;

// ── Estado ────────────────────────────────────────────────────────────────────
// La pausa no es una pantalla: la maneja la plataforma.
type Screen = "waiting" | "playing" | "won" | "lost";

type Cell = { col: number; row: number };

type Fruit = Cell & { sprite: Frame };

type State = {
  screen: Screen;
  snake: Cell[]; // la cabeza es la primera
  direction: Direction;
  turns: Direction[]; // giros pendientes, uno por paso
  stepTime: number; // tiempo acumulado del paso (s)
  fruit: Fruit | null; // null cuando no queda ninguna casilla libre
  eaten: number; // de aquí salen el nivel y la velocidad
  score: number;
};

// La fruta se coloca después, en una casilla libre.
function createInitialState(): State {
  return {
    screen: "waiting",
    snake: Array.from({ length: START_LENGTH }, (_, i) => ({
      col: START_HEAD_COL - i,
      row: START_ROW,
    })),
    direction: "right",
    turns: [],
    stepTime: 0,
    fruit: null,
    eaten: 0,
    score: 0,
  };
}
