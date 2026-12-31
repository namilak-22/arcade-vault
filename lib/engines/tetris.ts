// Porte de references/started-games/02-tetris/game.js.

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
const NUT_CHANCE = 0.05; // probabilidad de que salga la tuerca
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
const DEFAULT_SKIN: SkinId = "neon";
const SKIN_KEY = "av_caida_skin";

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
