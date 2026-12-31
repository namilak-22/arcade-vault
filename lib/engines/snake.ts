// SERPENTINA: un Snake de teclado. Sus reglas están en specs/10-juego-serpentina.md.

import { FRUIT_SPRITES, type Frame } from "./snake-sprites";
import type { CreateEngine, EngineStats } from "./types";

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
const SNAKE_INSET = 2; // margen de cada tramo dentro de su casilla
const SNAKE_GLOW = 12;
const EYE_SIZE = 6;
const EYE_OFFSET = 8; // del centro de la cabeza, hacia delante y a cada lado
const HINT = "Flechas o WASD para empezar";
// Filas donde cabe la ayuda sin tapar la serpiente; la segunda, por la fruta.
const HINT_ROW = 9;
const HINT_ALT_ROW = 5;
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
const speedFor = (level: number) => Math.min(BASE_SPEED + level - 1, MAX_SPEED);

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

// ── Motor ─────────────────────────────────────────────────────────────────────
export const createSnake: CreateEngine = (canvas, callbacks) => {
  const ctx = canvas.getContext("2d")!;
  const state = createInitialState();

  // ── Dibujo ──────────────────────────────────────────────────────────────────
  // Puntuación, nivel y fin de partida los muestra el reproductor.
  function drawBoard() {
    ctx.fillStyle = BACKGROUND_COLOR;
    ctx.fillRect(0, 0, W, H);

    // Los medios píxeles dejan las líneas de 1 px nítidas.
    ctx.strokeStyle = GRID_COLOR;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = CELL; x < W; x += CELL) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, H);
    }
    for (let y = CELL; y < H; y += CELL) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(W, y + 0.5);
    }
    ctx.stroke();

    ctx.strokeStyle = SNAKE_COLOR;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, W - 2, H - 2);
  }

  function drawFruit() {
    const { fruit } = state;
    if (!loaded || !fruit) return;
    const { sx, sy, sw, sh } = fruit.sprite;
    const w = sw * FRUIT_SCALE;
    const h = sh * FRUIT_SCALE;
    const x = fruit.col * CELL + (CELL - w) / 2;
    const y = fruit.row * CELL + (CELL - h) / 2;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet, sx, sy, sw, sh, x, y, w, h);
  }

  // Rellena los tramos de una vez, para calcular el resplandor una sola vez.
  function fillCells(cells: Cell[], color: string) {
    const size = CELL - 2 * SNAKE_INSET;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const { col, row } of cells) {
      ctx.rect(col * CELL + SNAKE_INSET, row * CELL + SNAKE_INSET, size, size);
    }
    ctx.fill();
  }

  function drawSnake() {
    const [head, ...body] = state.snake;
    ctx.save();
    ctx.shadowColor = SNAKE_COLOR;
    ctx.shadowBlur = SNAKE_GLOW;
    fillCells(body, SNAKE_COLOR);
    fillCells([head], HEAD_COLOR);
    ctx.restore();

    // Los ojos van en el lado hacia el que avanza.
    const move = STEPS[state.direction];
    const x = head.col * CELL + CELL / 2 + move.col * EYE_OFFSET;
    const y = head.row * CELL + CELL / 2 + move.row * EYE_OFFSET;
    ctx.fillStyle = EYE_COLOR;
    for (const side of [-EYE_OFFSET, EYE_OFFSET]) {
      ctx.fillRect(
        x + Math.abs(move.row) * side - EYE_SIZE / 2,
        y + Math.abs(move.col) * side - EYE_SIZE / 2,
        EYE_SIZE,
        EYE_SIZE,
      );
    }
  }

  function drawHint() {
    const row = state.fruit?.row === HINT_ROW ? HINT_ALT_ROW : HINT_ROW;
    ctx.fillStyle = HEAD_COLOR;
    ctx.font = "16px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(HINT, W / 2, row * CELL + CELL / 2);
  }

  function render() {
    drawBoard();
    drawFruit();
    drawSnake();
    if (state.screen === "waiting") drawHint();
  }

  // ── Carga de la imagen ──────────────────────────────────────────────────────
  const sheet = new Image();
  let loaded = false;

  sheet.onload = () => {
    loaded = true;
    render();
  };
  sheet.onerror = () => console.error("No se pudo cargar la hoja de frutas");
  sheet.src = `${ASSETS}/fruits.png`;

  // ── Entrada ─────────────────────────────────────────────────────────────────
  let paused = false;

  function onKeyDown(e: KeyboardEvent) {
    // En pausa (también con el modal abierto) o sin partida, no se captura.
    if (paused || state.screen === "won" || state.screen === "lost") return;
    // Los atajos del navegador no se capturan.
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const direction = KEY_DIRECTIONS[e.code];
    if (!direction) return;
    e.preventDefault();
    // Sin la imagen no hay fruta: la serpiente todavía no arranca.
    if (e.repeat || !loaded) return;
    turn(state, direction);
  }

  // ── Avisos ──────────────────────────────────────────────────────────────────
  let sent: EngineStats | null = null;
  let gameOverSent = false;

  function notify() {
    const { score, eaten, screen } = state;
    const level = levelFor(eaten);
    if (!sent || sent.score !== score || sent.level !== level) {
      sent = { score, level }; // sin vidas
      callbacks.onStats(sent);
    }
    if ((screen === "won" || screen === "lost") && !gameOverSent) {
      gameOverSent = true;
      callbacks.onGameOver(score);
    }
  }

  // ── Bucle ───────────────────────────────────────────────────────────────────
  let frame = 0;
  let lastTime: number | null = null;
  let destroyed = false;

  function loop(ts: number) {
    // Se pide antes de avisar: un aviso puede pausar o destruir el motor.
    frame = requestAnimationFrame(loop);
    const dt =
      lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, MAX_FRAME_TIME);
    lastTime = ts;
    update(state, dt);
    render();
    notify();
  }

  function start() {
    lastTime = null; // el tiempo parado no cuenta
    frame = requestAnimationFrame(loop);
  }

  // Olvida los giros pendientes y el tiempo acumulado del paso.
  function pause() {
    if (paused || destroyed) return;
    paused = true;
    cancelAnimationFrame(frame);
    state.turns = [];
    state.stepTime = 0;
  }

  function resume() {
    if (!paused || destroyed) return;
    paused = false;
    start();
  }

  function restart() {
    if (destroyed) return;
    cancelAnimationFrame(frame);
    Object.assign(state, createInitialState());
    paused = false;
    sent = null;
    gameOverSent = false;
    start();
    render(); // el tablero se ve aunque la imagen aún no haya cargado
    notify();
  }

  function destroy() {
    destroyed = true;
    cancelAnimationFrame(frame);
    // Si la imagen aún no cargó, que al llegar no dibuje nada.
    sheet.onload = null;
    sheet.onerror = null;
    window.removeEventListener("keydown", onKeyDown);
  }

  window.addEventListener("keydown", onKeyDown);
  restart();

  return { pause, resume, restart, destroy };
};
