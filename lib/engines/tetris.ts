// Porte de references/started-games/02-tetris/game.js.

import type { CreateEngine, EngineStats } from "./types";

// ── Tablero y lienzo ──────────────────────────────────────────────────────────
const W = 800;
const H = 600;
const COLS = 10;
const ROWS = 20;
const BLOCK = 30;
const BOARD_X = (W - COLS * BLOCK) / 2;
const NEXT_SIZE = 120;
const ACCENT = "#00f0ff"; // borde y rótulos: no cambian con la skin

// ── Reglas ────────────────────────────────────────────────────────────────────
const LINE_SCORES = [0, 100, 300, 500, 800];
const NUT_CHANCE = 0; // tuerca desactivada; al activarla, 0.05 y su forma en PIECES
const POWERUP_CHANCE = 0.05; // probabilidad de que salga un power-up (cualquiera de los 5)
const FREEZE_MS = 5000;
const BLAST_SCORE = 10; // puntos por bloque destruido con bomba o rayo
const MAX_START_LEVEL = 10; // en el nivel 11 la velocidad ya topa en el mínimo
const MAX_SCORE = 9_999_999; // saveScore rechaza más

// ── Piezas ────────────────────────────────────────────────────────────────────
// El tipo de pieza es también su índice de color y el valor de la celda.
const NUT = 8,
  BOMB = 9,
  BOLT = 10,
  TINT = 11,
  GRAVITY = 12,
  FREEZE = 13,
  WILD = 14; // el comodín solo existe en el tablero
const POWERUPS = [BOMB, BOLT, TINT, GRAVITY, FREEZE];

const PIECES: readonly (readonly (readonly number[])[])[] = [
  [],
  [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ], // I
  [
    [2, 2],
    [2, 2],
  ], // O
  [
    [0, 3, 0],
    [3, 3, 3],
    [0, 0, 0],
  ], // T
  [
    [0, 4, 4],
    [4, 4, 0],
    [0, 0, 0],
  ], // S
  [
    [5, 5, 0],
    [0, 5, 5],
    [0, 0, 0],
  ], // Z
  [
    [6, 0, 0],
    [6, 6, 6],
    [0, 0, 0],
  ], // J
  [
    [0, 0, 7],
    [7, 7, 7],
    [0, 0, 0],
  ], // L
  /*  [
    [8, 8, 8],
    [8, 0, 8],
    [8, 8, 8],
  ], */ // tuerca
  [], // tuerca desactivada: guarda su lugar para no recorrer los tipos
  [[9]], // bomba
  [[10]], // rayo
  [[11]], // tinte
  [[12]], // gravedad
  [[13]], // congelar
];

const ICONS: Partial<Record<number, string>> = {
  [BOMB]: "💣",
  [BOLT]: "⚡",
  [TINT]: "🎨",
  [GRAVITY]: "⬇️",
  [FREEZE]: "❄️",
  [WILD]: "★",
};

// ── Skins (tema oscuro) ───────────────────────────────────────────────────────
// Cada función dibuja el cuerpo de un bloque; (px, py) es la esquina de la celda.
type DrawBlockBody = (
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  size: number,
  color: string,
) => void;

// Las formas de Neon con el color sólido, sin resplandor.
const drawClassicBlock: DrawBlockBody = (ctx, px, py, size, color) => {
  ctx.fillStyle = color;
  ctx.fillRect(px + 3, py + 3, size - 6, size - 6);
};

const drawRetroBlock: DrawBlockBody = (ctx, px, py, size, color) => {
  ctx.fillStyle = color;
  ctx.fillRect(px + 1, py + 1, size - 2, size - 2);
  // brillo
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(px + 1, py + 1, size - 2, 4);
};

const drawNeonBlock: DrawBlockBody = (ctx, px, py, size, color) => {
  const alpha = ctx.globalAlpha;
  // interior tenue
  ctx.globalAlpha = alpha * 0.25;
  ctx.fillStyle = color;
  ctx.fillRect(px + 3, py + 3, size - 6, size - 6);
  // contorno luminoso
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.strokeRect(px + 3, py + 3, size - 6, size - 6);
};

function roundedPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

const drawPastelBlock: DrawBlockBody = (ctx, px, py, size, color) => {
  ctx.fillStyle = color;
  roundedPath(ctx, px + 1.5, py + 1.5, size - 3, size - 3, size * 0.3);
  ctx.fill();
  // brillo superior
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  roundedPath(ctx, px + 6, py + 4, size - 12, 5, 2.5);
  ctx.fill();
};

// Textura de 7×7 «píxeles»: L = luz, D = sombra, . = color base
const PIXEL_PATTERN = [
  "LLLLLLD",
  "LL....D",
  "L..D..D",
  "L.D.L.D",
  "L..L..D",
  "L.....D",
  "DDDDDDD",
];

const drawPixelBlock: DrawBlockBody = (ctx, px, py, size, color) => {
  const cell = (size - 2) / PIXEL_PATTERN.length;
  ctx.fillStyle = color;
  ctx.fillRect(px + 1, py + 1, size - 2, size - 2);
  PIXEL_PATTERN.forEach((row, r) => {
    [...row].forEach((pixel, c) => {
      if (pixel === ".") return;
      ctx.fillStyle =
        pixel === "L" ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.35)";
      ctx.fillRect(px + 1 + c * cell, py + 1 + r * cell, cell, cell);
    });
  });
};

type Skin = {
  name: string;
  colors: readonly string[]; // por tipo de pieza; el 0 es la celda vacía
  background: string;
  grid: string;
  ghostAlpha: number;
  star: string;
  freeze: string;
  draw: DrawBlockBody;
};

// En el orden del selector.
const SKINS = {
  clasico: {
    name: "Clásico",
    colors: [
      "",
      "#00d0e0",
      "#f0d000",
      "#a020d0",
      "#20b830",
      "#e02020",
      "#2050e0",
      "#f08000",
      "#707070",
      "#707070",
      "#707070",
      "#707070",
      "#707070",
      "#707070",
      "#e0208a",
    ],
    background: "#000000",
    grid: "#14142a",
    ghostAlpha: 0.35,
    star: "#fff",
    freeze: "#00d0e0",
    draw: drawClassicBlock,
  },
  neon: {
    name: "Neon",
    colors: [
      "",
      "#00f0ff",
      "#fff200",
      "#d400ff",
      "#39ff14",
      "#ff1744",
      "#2979ff",
      "#ff9100",
      "#e0e0ff",
      "#7c4dff",
      "#7c4dff",
      "#7c4dff",
      "#7c4dff",
      "#7c4dff",
      "#ff2bd6",
    ],
    background: "#000000",
    grid: "#14142a",
    ghostAlpha: 0.35,
    star: "#fff",
    freeze: "#00f0ff",
    draw: drawNeonBlock,
  },
  retro: {
    name: "Retro",
    colors: [
      "",
      "#4dd0e1",
      "#ffd54f",
      "#ba68c8",
      "#81c784",
      "#e57373",
      "#90caf9",
      "#ffb74d",
      "#9e9e9e",
      "#5c6bc0",
      "#5c6bc0",
      "#5c6bc0",
      "#5c6bc0",
      "#5c6bc0",
      "#f06292",
    ],
    background: "#1a1a25",
    grid: "#22222e",
    ghostAlpha: 0.2,
    star: "#fff",
    freeze: "#29b6f6",
    draw: drawRetroBlock,
  },
  pastel: {
    name: "Pastel",
    colors: [
      "",
      "#a8e6ef",
      "#fff1a8",
      "#dcc2f0",
      "#c1eac5",
      "#f7bcbc",
      "#bcd4f6",
      "#ffd6ae",
      "#d5d5dd",
      "#c3c8f2",
      "#c3c8f2",
      "#c3c8f2",
      "#c3c8f2",
      "#c3c8f2",
      "#f9bfd9",
    ],
    background: "#2e2a3d",
    grid: "#3a3650",
    ghostAlpha: 0.5,
    star: "#8e2c62",
    freeze: "#8fd3f4",
    draw: drawPastelBlock,
  },
  pixel: {
    name: "Pixel art",
    colors: [
      "",
      "#00b8d4",
      "#f4b400",
      "#9c27b0",
      "#43a047",
      "#e53935",
      "#1e88e5",
      "#f4701f",
      "#808080",
      "#3949ab",
      "#3949ab",
      "#3949ab",
      "#3949ab",
      "#3949ab",
      "#d81b60",
    ],
    background: "#1a1a25",
    grid: "#26262f",
    ghostAlpha: 0.25,
    star: "#fff",
    freeze: "#29b6f6",
    draw: drawPixelBlock,
  },
} satisfies Record<string, Skin>;

type SkinId = keyof typeof SKINS;

const SKIN_IDS = Object.keys(SKINS) as SkinId[];
const DEFAULT_SKIN: SkinId = "clasico";

// Para ENGINES: la barra del reproductor cambia de skin con estos datos.
export const TETRIS_SKINS = SKIN_IDS.map((id) => ({
  id,
  name: SKINS[id].name,
}));

// ── Estado ────────────────────────────────────────────────────────────────────
type Board = number[][]; // 0 = celda vacía

type Piece = { type: number; shape: number[][]; x: number; y: number };

type GameState = {
  phase: "select" | "playing" | "gameover";
  board: Board;
  current: Piece;
  next: Piece;
  score: number;
  lines: number;
  level: number;
  startLevel: number;
  dropInterval: number; // ms entre caídas
  dropAccum: number; // ms acumulados para la siguiente
  freezeMs: number; // ms que le quedan a Congelar
};

const createBoard = (): Board =>
  Array.from({ length: ROWS }, () => new Array<number>(COLS).fill(0));

function randomPiece(): Piece {
  const roll = Math.random();
  let type: number;
  if (roll < NUT_CHANCE) type = NUT;
  else if (roll < NUT_CHANCE + POWERUP_CHANCE)
    type = POWERUPS[Math.floor(Math.random() * POWERUPS.length)];
  else type = Math.floor(Math.random() * 7) + 1;
  const shape = PIECES[type].map((row) => [...row]);
  return {
    type,
    shape,
    x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2),
    y: 0,
  };
}

// Estado previo a la partida: el selector, con el tablero vacío.
function createState(startLevel: number): GameState {
  return {
    phase: "select",
    board: createBoard(),
    current: randomPiece(),
    next: randomPiece(),
    score: 0,
    lines: 0,
    level: startLevel,
    startLevel,
    dropInterval: 0, // lo fija el comienzo de la partida
    dropAccum: 0,
    freezeMs: 0,
  };
}

// ── Reglas ────────────────────────────────────────────────────────────────────
// Modifican el estado que reciben: es el de una instancia de createTetris.
function addPoints(state: GameState, points: number) {
  state.score = Math.min(MAX_SCORE, state.score + points);
}

function collide(board: Board, shape: number[][], ox: number, oy: number) {
  return shape.some((row, r) =>
    row.some((value, c) => {
      if (!value) return false;
      const x = ox + c;
      const y = oy + r;
      if (x < 0 || x >= COLS || y >= ROWS) return true;
      return y >= 0 && board[y][x] !== 0;
    }),
  );
}

// ¿Puede la pieza actual desplazarse (dx, dy)?
function fits({ board, current }: GameState, dx: number, dy: number) {
  return !collide(board, current.shape, current.x + dx, current.y + dy);
}

function move(state: GameState, dx: number) {
  if (fits(state, dx, 0)) state.current.x += dx;
}

function rotateCW(shape: number[][]) {
  return shape[0].map((_, c) => shape.map((row) => row[c]).reverse());
}

// Rotación con desplazamientos junto a paredes y bloques.
function tryRotate({ board, current }: GameState) {
  const rotated = rotateCW(current.shape);
  for (const kick of [0, -1, 1, -2, 2]) {
    if (!collide(board, rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      return;
    }
  }
}

function merge({ board, current }: GameState) {
  current.shape.forEach((row, r) =>
    row.forEach((value, c) => {
      if (value) board[current.y + r][current.x + c] = value;
    }),
  );
}

const speedFor = (level: number) => Math.max(100, 1000 - (level - 1) * 90);

function removeRow(board: Board, y: number) {
  board.splice(y, 1);
  board.unshift(new Array<number>(COLS).fill(0));
}

// Una fila se limpia si está llena, o si tiene un comodín y un solo hueco.
function clearLines(state: GameState) {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    const gaps = state.board[r].filter((v) => v === 0).length;
    if (gaps === 0 || (gaps === 1 && state.board[r].includes(WILD))) {
      removeRow(state.board, r);
      cleared++;
      r++; // la fila que bajó queda en el mismo índice
    }
  }
  if (!cleared) return;
  state.lines += cleared;
  addPoints(state, LINE_SCORES[Math.min(cleared, 4)] * state.level);
  state.level = state.startLevel + Math.floor(state.lines / 10);
  state.dropInterval = speedFor(state.level);
}

// ── Power-ups ─────────────────────────────────────────────────────────────────
function destroyCell(state: GameState, r: number, c: number) {
  if (!state.board[r][c]) return;
  state.board[r][c] = 0;
  addPoints(state, BLAST_SCORE * state.level);
}

// Bomba: destruye el área de 3×3.
function explode(state: GameState, x: number, y: number) {
  for (let r = Math.max(0, y - 1); r <= Math.min(ROWS - 1, y + 1); r++)
    for (let c = Math.max(0, x - 1); c <= Math.min(COLS - 1, x + 1); c++)
      destroyCell(state, r, c);
}

// Rayo: destruye su columna y su fila, y lo de arriba baja.
function strike(state: GameState, x: number, y: number) {
  for (let r = 0; r < ROWS; r++) destroyCell(state, r, x);
  for (let c = 0; c < COLS; c++) destroyCell(state, y, c);
  removeRow(state.board, y);
}

// Tinte: convierte en comodines todas las celdas del color que hay debajo.
function tint(state: GameState, x: number, y: number) {
  let target = y + 1 < ROWS ? state.board[y + 1][x] : 0;
  if (!target || target === WILD) {
    const colors = [...new Set(state.board.flat())].filter(
      (v) => v && v !== WILD,
    );
    if (!colors.length) return;
    target = colors[Math.floor(Math.random() * colors.length)];
  }
  state.board = state.board.map((row) =>
    row.map((v) => (v === target ? WILD : v)),
  );
}

// Gravedad: compacta cada columna.
function applyGravity({ board }: GameState) {
  for (let c = 0; c < COLS; c++) {
    const stack = board.map((row) => row[c]).filter((v) => v);
    const empty = ROWS - stack.length;
    for (let r = 0; r < ROWS; r++)
      board[r][c] = r < empty ? 0 : stack[r - empty];
  }
}

function applyPowerup(state: GameState) {
  const { type, x, y } = state.current;
  switch (type) {
    case BOMB:
      explode(state, x, y);
      break;
    case BOLT:
      strike(state, x, y);
      break;
    case TINT:
      tint(state, x, y);
      break;
    case GRAVITY:
      applyGravity(state);
      break;
    case FREEZE:
      state.freezeMs = FREEZE_MS;
      break;
  }
}

// ── Caída y aparición ─────────────────────────────────────────────────────────
function ghostY(state: GameState) {
  let dy = 0;
  while (fits(state, 0, dy + 1)) dy++;
  return state.current.y + dy;
}

// La partida termina si la pieza que aparece no cabe.
function spawn(state: GameState) {
  state.current = state.next;
  state.next = randomPiece();
  if (!fits(state, 0, 0)) state.phase = "gameover";
}

// Los power-ups actúan y nunca quedan en el tablero.
function lockPiece(state: GameState) {
  if (POWERUPS.includes(state.current.type)) applyPowerup(state);
  else merge(state);
  clearLines(state);
  spawn(state);
}

function hardDrop(state: GameState) {
  const y = ghostY(state);
  addPoints(state, (y - state.current.y) * 2);
  state.current.y = y;
  lockPiece(state);
}

function softDrop(state: GameState) {
  if (fits(state, 0, 1)) {
    state.current.y++;
    addPoints(state, 1);
  } else lockPiece(state);
}

// Gravedad de un fotograma: dt en ms. Congelar la detiene.
function update(state: GameState, dt: number) {
  if (state.phase !== "playing") return;
  if (state.freezeMs > 0) state.freezeMs = Math.max(0, state.freezeMs - dt);
  else state.dropAccum += dt;
  if (state.dropAccum < state.dropInterval) return;
  state.dropAccum = 0;
  if (fits(state, 0, 1)) state.current.y++;
  else lockPiece(state);
}

// Sale del selector con el nivel elegido.
function startGame(state: GameState) {
  Object.assign(state, createState(state.startLevel), { phase: "playing" });
  state.dropInterval = speedFor(state.level);
  spawn(state);
}

// ── Dibujo ────────────────────────────────────────────────────────────────────
// Puntuación y nivel los muestra el reproductor.
const BOARD_W = COLS * BLOCK;
const CENTER_X = BOARD_X + BOARD_W / 2;
const PANEL_X = BOARD_X + BOARD_W + 40;

function drawBlock(
  ctx: CanvasRenderingContext2D,
  skin: Skin,
  px: number,
  py: number,
  type: number,
  alpha = 1,
) {
  if (!type) return;
  // save/restore evita que alpha, sombra o estilos pasen al siguiente dibujo
  ctx.save();
  ctx.globalAlpha = alpha;
  skin.draw(ctx, px, py, BLOCK, skin.colors[type]);
  ctx.shadowBlur = 0;
  const icon = ICONS[type];
  if (icon) {
    ctx.fillStyle = skin.star; // solo afecta a ★; los emoji traen su color
    ctx.font = `${Math.floor(BLOCK * 0.6)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(icon, px + BLOCK / 2, py + BLOCK / 2 + 1);
  }
  ctx.restore();
}

// (x, y) es la esquina de la matriz en píxeles.
function drawShape(
  ctx: CanvasRenderingContext2D,
  skin: Skin,
  shape: number[][],
  x: number,
  y: number,
  alpha?: number,
) {
  shape.forEach((row, r) =>
    row.forEach((type, c) =>
      drawBlock(ctx, skin, x + c * BLOCK, y + r * BLOCK, type, alpha),
    ),
  );
}

function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  y: number,
  size = 14,
  color = "#fff",
  x = CENTER_X,
) {
  ctx.font = `${size}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawGrid(ctx: CanvasRenderingContext2D, skin: Skin) {
  ctx.strokeStyle = skin.grid;
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let c = 1; c < COLS; c++) {
    ctx.moveTo(BOARD_X + c * BLOCK, 0);
    ctx.lineTo(BOARD_X + c * BLOCK, H);
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.moveTo(BOARD_X, r * BLOCK);
    ctx.lineTo(BOARD_X + BOARD_W, r * BLOCK);
  }
  ctx.stroke();
}

function drawBoard(
  ctx: CanvasRenderingContext2D,
  skin: Skin,
  state: GameState,
) {
  ctx.fillStyle = skin.background;
  ctx.fillRect(BOARD_X, 0, BOARD_W, H);

  drawGrid(ctx, skin);
  drawShape(ctx, skin, state.board, BOARD_X, 0);

  // En el selector todavía no hay pieza en juego.
  if (state.phase !== "select") {
    const { shape, x, y } = state.current;
    const px = BOARD_X + x * BLOCK;
    drawShape(ctx, skin, shape, px, ghostY(state) * BLOCK, skin.ghostAlpha);
    drawShape(ctx, skin, shape, px, y * BLOCK);
  }

  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 2;
  ctx.strokeRect(BOARD_X - 1, 1, BOARD_W + 2, H - 2);

  // tiempo restante de Congelar
  if (state.freezeMs > 0) {
    ctx.fillStyle = skin.freeze;
    ctx.fillRect(BOARD_X, 0, BOARD_W * (state.freezeMs / FREEZE_MS), 5);
  }
}

function drawPanel(
  ctx: CanvasRenderingContext2D,
  skin: Skin,
  state: GameState,
) {
  const center = PANEL_X + NEXT_SIZE / 2;
  drawText(ctx, "LÍNEAS", 40, 14, ACCENT, center);
  drawText(ctx, String(state.lines), 70, 28, "#fff", center);
  drawText(ctx, "SIGUIENTE", 130, 14, ACCENT, center);

  const top = 150;
  ctx.fillStyle = skin.background;
  ctx.fillRect(PANEL_X, top, NEXT_SIZE, NEXT_SIZE);
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 1;
  ctx.strokeRect(PANEL_X, top, NEXT_SIZE, NEXT_SIZE);
  if (state.phase === "select") return;

  // Centrada por celdas en una rejilla de 4×4.
  const { shape } = state.next;
  const x = PANEL_X + Math.floor((4 - shape[0].length) / 2) * BLOCK;
  const y = top + Math.floor((4 - shape.length) / 2) * BLOCK;
  drawShape(ctx, skin, shape, x, y);
}

function drawSelector(
  ctx: CanvasRenderingContext2D,
  skin: Skin,
  startLevel: number,
  touch: boolean,
) {
  drawText(ctx, "NIVEL INICIAL", 180, 20, ACCENT);
  drawText(ctx, String(startLevel), 240, 56);
  // un bloque de cada una de las 7 piezas, con la skin actual
  for (let type = 1; type <= 7; type++)
    drawBlock(ctx, skin, CENTER_X + (type - 4.5) * BLOCK, 310, type);
  // U+FE0E: sin él, iOS dibuja ◀ y ▶ como emoji.
  drawText(ctx, touch ? "◀\uFE0E ▶\uFE0E nivel" : "← → nivel", 400);
  drawText(ctx, touch ? "CAER empezar" : "ESPACIO empezar", 425);
}

function draw(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  skinId: SkinId,
  touch: boolean,
) {
  const skin = SKINS[skinId];
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  drawBoard(ctx, skin, state);
  drawPanel(ctx, skin, state);
  if (state.phase === "select")
    drawSelector(ctx, skin, state.startLevel, touch);
}

// ── Motor ─────────────────────────────────────────────────────────────────────
export const createTetris: CreateEngine = (canvas, callbacks, options) => {
  const ctx = canvas.getContext("2d")!;

  let state = createState(1);
  let skinId: SkinId = DEFAULT_SKIN;
  let paused = false;
  let destroyed = false;
  // Espacio empezó la partida: sus repeticiones no hacen caída instantánea.
  let blockDrop = false;

  const render = () => draw(ctx, state, skinId, options?.touch ?? false);

  // ── Avisos ──────────────────────────────────────────────────────────────────
  let sent: EngineStats | null = null;
  let gameOverSent = false;

  function notify() {
    const { score, level, phase } = state;
    if (!sent || sent.score !== score || sent.level !== level) {
      sent = { score, level };
      callbacks.onStats(sent);
    }
    if (phase === "gameover" && !gameOverSent) {
      gameOverSent = true;
      callbacks.onGameOver(score);
    }
  }

  // ── Teclado ─────────────────────────────────────────────────────────────────
  // Cada función devuelve si la tecla actúa en su fase.
  function selectorKey(code: string, repeat: boolean) {
    switch (code) {
      case "ArrowLeft":
      case "ArrowRight": {
        const step = code === "ArrowLeft" ? -1 : 1;
        state.startLevel = Math.min(
          MAX_START_LEVEL,
          Math.max(1, state.startLevel + step),
        );
        state.level = state.startLevel;
        return true;
      }
      case "Space":
      case "Enter":
      case "NumpadEnter":
        if (!repeat) {
          blockDrop = code === "Space";
          startGame(state);
        }
        return true;
      default:
        return false;
    }
  }

  // Se conserva la repetición de teclas del sistema, como en el original.
  function playingKey(code: string, repeat: boolean) {
    switch (code) {
      case "ArrowLeft":
        move(state, -1);
        return true;
      case "ArrowRight":
        move(state, 1);
        return true;
      case "ArrowDown":
        softDrop(state);
        return true;
      case "ArrowUp":
      case "KeyX":
        tryRotate(state);
        return true;
      case "Space":
        if (!repeat) blockDrop = false;
        if (!blockDrop) hardDrop(state);
        return true;
      default:
        return false;
    }
  }

  // Devuelve si la tecla actúa. En pausa (también con el modal abierto) o sin partida, no.
  function press(code: string, repeat = false) {
    if (paused || state.phase === "gameover") return false;
    const used =
      state.phase === "select"
        ? selectorKey(code, repeat)
        : playingKey(code, repeat);
    if (!used) return false;
    render();
    notify();
    return true;
  }

  // Ninguna acción dura mientras se mantiene la tecla: no hay nada que soltar.
  function release() {}

  function onKeyDown(e: KeyboardEvent) {
    // Los atajos del navegador no se capturan.
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (press(e.code, e.repeat)) e.preventDefault();
  }

  // ── Bucle ───────────────────────────────────────────────────────────────────
  let frame = 0;
  let lastTime: number | null = null;

  function loop(ts: number) {
    // Se pide antes de avisar: un aviso puede pausar o destruir el motor.
    frame = requestAnimationFrame(loop);
    const dt = lastTime === null ? 0 : Math.max(0, ts - lastTime);
    lastTime = ts;
    update(state, dt);
    render();
    notify();
  }

  function start() {
    lastTime = null; // el tiempo parado no cuenta
    frame = requestAnimationFrame(loop);
  }

  function pause() {
    if (paused || destroyed) return;
    paused = true;
    cancelAnimationFrame(frame);
  }

  function resume() {
    if (!paused || destroyed) return;
    paused = false;
    start();
  }

  function restart() {
    if (destroyed) return;
    cancelAnimationFrame(frame);
    state = createState(state.startLevel); // el selector conserva el último nivel
    paused = false;
    blockDrop = false;
    sent = null;
    gameOverSent = false;
    start();
    render();
    notify();
  }

  function setSkin(id: string) {
    if (destroyed) return;
    skinId = Object.hasOwn(SKINS, id) ? (id as SkinId) : DEFAULT_SKIN;
    render(); // en pausa no hay bucle que redibuje
  }

  function destroy() {
    destroyed = true;
    cancelAnimationFrame(frame);
    window.removeEventListener("keydown", onKeyDown);
  }

  window.addEventListener("keydown", onKeyDown);
  restart();

  return { pause, resume, restart, destroy, setSkin, press, release };
};
