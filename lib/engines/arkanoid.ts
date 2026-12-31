// Porte de references/started-games/03-arkanoid/game.js.

import type { BlockColor } from "./arkanoid-sprites";
import type { CreateEngine } from "./types";

// ── Lienzo y entrada ──────────────────────────────────────────────────────────
const W = 800;
const H = 600;
const ASSETS = "/assets/bloque-buster";

const LEFT_KEYS = ["ArrowLeft", "KeyA"];
const RIGHT_KEYS = ["ArrowRight", "KeyD"];

// ── Paleta y pelota ───────────────────────────────────────────────────────────
const PADDLE_HEIGHT = 14;
const PADDLE_Y = 560;
const PADDLE_SPEED = 600; // px/s con teclado

const BALL_SIZE = 16;
const SERVE_ANGLE = 30 * (Math.PI / 180); // a la derecha de la vertical
// Ángulo máximo de salida en los extremos de la paleta, respecto a la vertical.
const MAX_BOUNCE_ANGLE = 60 * (Math.PI / 180);

// ── Campo ─────────────────────────────────────────────────────────────────────
// Alto de la franja superior; su borde inferior es el techo.
const HUD_HEIGHT = 40;

const BLOCK_WIDTH = 64;
const BLOCK_HEIGHT = 32;
const WALL_X = 80;
// Deja un hueco bajo el techo para que la pelota pueda romper el muro por arriba.
const WALL_Y = 120;

// Color de cada carácter del layout; '.' es un hueco.
const BLOCK_COLORS: Record<string, BlockColor> = {
  R: "red",
  Y: "yellow",
  G: "green",
  C: "cyan",
  M: "magenta",
  H: "hotpink",
  X: "gray",
};

// ── Niveles ───────────────────────────────────────────────────────────────────
// Un carácter por columna; cada cadena es una fila, de arriba abajo.
const LEVELS = [
  {
    ballSpeed: 420,
    paddleWidth: 162,
    layout: [
      "RRRRRRRRRR",
      "YYYYYYYYYY",
      "GGGGGGGGGG",
      "CCCCCCCCCC",
      "MMMMMMMMMM",
      "HHHHHHHHHH",
    ],
  },
  {
    ballSpeed: 450,
    paddleWidth: 150,
    layout: [
      "....XX....",
      "...RRRR...",
      "..YYYYYY..",
      ".GGGGGGGG.",
      "CCCCCCCCCC",
    ],
  },
  {
    ballSpeed: 480,
    paddleWidth: 138,
    layout: [
      "XX..XX..XX",
      "RR..RR..RR",
      "YY..YY..YY",
      "GG..GG..GG",
      "CC..CC..CC",
      "MM..MM..MM",
      "HH..HH..HH",
    ],
  },
  {
    ballSpeed: 510,
    paddleWidth: 126,
    layout: [
      "....RR....",
      "...YYYY...",
      "..GGXXGG..",
      ".CCXXXXCC.",
      ".MMXXXXMM.",
      "..HHXXHH..",
      "...YYYY...",
      "....RR....",
    ],
  },
  {
    ballSpeed: 540,
    paddleWidth: 114,
    layout: [
      "XXXXXXXXXX",
      "X........X",
      "X.RRRRRR.X",
      "X.YYYYYY.X",
      "X.GGGGGG.X",
      "X.CCCCCC.X",
      "X........X",
      "XXXX..XXXX",
    ],
  },
];

// ── Puntos, vidas y tiempos ───────────────────────────────────────────────────
const POINTS_PER_BLOCK = 10;
// Los grises aguantan más golpes y valen más.
const GRAY_HITS = 2;
const POINTS_PER_GRAY = 20;
const INITIAL_LIVES = 3;
const MAX_LIVES = 5;

// Color con el que se tiñe el desmoronamiento de los grises.
const GRAY_TINT = "#8a88a0";

// Tiempo máximo por cuadro (s), para evitar saltos grandes.
const MAX_FRAME_TIME = 1 / 30;

// ── Estado ────────────────────────────────────────────────────────────────────
// La pausa no es una pantalla: la maneja la plataforma.
type Screen = "serve" | "playing" | "levelComplete" | "won" | "lost";

type Rect = { x: number; y: number; w: number; h: number };

type Block = Rect & {
  color: BlockColor;
  hits: number; // golpes que le faltan
  alive: boolean;
};

type Explosion = Rect & { color: BlockColor; elapsed: number }; // ms

type State = {
  screen: Screen;
  level: number; // de 1 a LEVELS.length
  score: number;
  lives: number;
  paddle: Rect;
  ball: { x: number; y: number; size: number; vx: number; vy: number };
  blocks: Block[];
  explosions: Explosion[];
};

function createBlocks(layout: string[]): Block[] {
  return layout.flatMap((line, row) =>
    [...line].flatMap((char, column) => {
      if (char === ".") return [];
      const color = BLOCK_COLORS[char];
      return {
        x: WALL_X + column * BLOCK_WIDTH,
        y: WALL_Y + row * BLOCK_HEIGHT,
        w: BLOCK_WIDTH,
        h: BLOCK_HEIGHT,
        color,
        hits: color === "gray" ? GRAY_HITS : 1,
        alive: true,
      };
    }),
  );
}

export const createArkanoid: CreateEngine = () => {
  const state: State = {
    screen: "serve",
    level: 1,
    score: 0,
    lives: INITIAL_LIVES,
    paddle: {
      x: (W - LEVELS[0].paddleWidth) / 2,
      y: PADDLE_Y,
      w: LEVELS[0].paddleWidth,
      h: PADDLE_HEIGHT,
    },
    ball: { x: 0, y: 0, size: BALL_SIZE, vx: 0, vy: 0 },
    blocks: createBlocks(LEVELS[0].layout),
    explosions: [],
  };

  // La entrada, el bucle y el dibujo llegan en los pasos siguientes.
  return {
    pause: () => {},
    resume: () => {},
    restart: () => {},
    destroy: () => {},
  };
};
