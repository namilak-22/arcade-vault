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

const OPPOSITES: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

// Lo que avanza la cabeza en cada dirección, en casillas.
const STEPS: Record<Direction, Cell> = {
  up: { col: 0, row: -1 },
  down: { col: 0, row: 1 },
  left: { col: -1, row: 0 },
  right: { col: 1, row: 0 },
};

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

function createInitialState(): State {
  const state: State = {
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
  placeFruit(state);
  return state;
}

// ── Actualización ─────────────────────────────────────────────────────────────
const levelFor = (eaten: number) => 1 + Math.floor(eaten / FRUITS_PER_LEVEL);

// Casillas por segundo. El nivel sigue subiendo después del tope.
const speedFor = (level: number) =>
  Math.min(BASE_SPEED + level - 1, MAX_SPEED);

const sameCell = (a: Cell, b: Cell) => a.col === b.col && a.row === b.row;

const randomItem = <T>(items: T[]) =>
  items[Math.floor(Math.random() * items.length)];

// Pone una fruta al azar en una casilla libre, o ninguna si no queda sitio.
function placeFruit(state: State) {
  const taken = new Set(state.snake.map(({ col, row }) => row * COLS + col));
  const free = Array.from({ length: COLS * ROWS }, (_, i) => i).filter(
    (i) => !taken.has(i),
  );
  if (free.length === 0) {
    state.fruit = null;
    return;
  }
  const index = randomItem(free);
  state.fruit = {
    col: index % COLS,
    row: Math.floor(index / COLS),
    sprite: randomItem(FRUITS),
  };
}

// Guarda el giro que pide una tecla. La primera dirección arranca la partida.
function turn(state: State, direction: Direction) {
  if (state.screen === "waiting") {
    // La cola está a la izquierda: no se puede salir hacia allí.
    if (direction === "left") return;
    state.screen = "playing";
  }
  if (state.screen !== "playing") return;

  const last = state.turns.at(-1) ?? state.direction;
  if (direction === last || direction === OPPOSITES[last]) return;
  if (state.turns.length >= MAX_PENDING_TURNS) return;
  state.turns.push(direction);
}

// Avanza una casilla.
function step(state: State) {
  state.direction = state.turns.shift() ?? state.direction;
  const move = STEPS[state.direction];
  const head = {
    col: state.snake[0].col + move.col,
    row: state.snake[0].row + move.row,
  };

  const eats = state.fruit !== null && sameCell(head, state.fruit);
  // Si no come, la cola deja libre su casilla en este mismo paso.
  const body = eats ? state.snake : state.snake.slice(0, -1);
  const outside =
    head.col < 0 || head.col >= COLS || head.row < 0 || head.row >= ROWS;
  if (outside || body.some((cell) => sameCell(cell, head))) {
    state.screen = "lost";
    return;
  }

  state.snake = [head, ...body];
  if (!eats) return;

  state.eaten += 1;
  state.score += POINTS_PER_FRUIT;
  placeFruit(state);
  if (state.fruit === null) state.screen = "won";
}

function update(state: State, dt: number) {
  if (state.screen !== "playing") return;
  state.stepTime += dt;
  const interval = 1 / speedFor(levelFor(state.eaten));
  if (state.stepTime < interval) return;
  state.stepTime -= interval;
  step(state);
}
