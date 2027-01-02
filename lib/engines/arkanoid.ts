// Porte de references/started-games/03-arkanoid/game.js.

import {
  BALL_SPRITE,
  BLOCK_SPRITES,
  DAMAGED_GRAY_SPRITE,
  EXPLOSION_DURATION,
  EXPLOSION_FRAMES,
  PADDLE_SPRITE,
  type BlockColor,
  type Frame,
} from "./arkanoid-sprites";
import type { CreateEngine, EngineStats } from "./types";

// ── Lienzo y entrada ──────────────────────────────────────────────────────────
const W = 800;
const H = 600;
const ASSETS = "/assets/bloque-buster";

const LEFT_KEYS = ["ArrowLeft", "KeyA"];
const RIGHT_KEYS = ["ArrowRight", "KeyD"];
// Teclas que no deben desplazar la página durante la partida.
const GAME_KEYS = [...LEFT_KEYS, ...RIGHT_KEYS, "Space"];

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

// ── Skins ─────────────────────────────────────────────────────────────────────
const PADDLE_CAP = 14; // ancho de cada remate de la paleta dibujada
const SHARD_COLUMNS = 4;
const SHARD_ROWS = 2;
const SHARD_SPREAD = 0.6; // cuánto se separan los trozos de un bloque roto

// Añade al trazado actual las formas de un grupo, metidas `inset` píxeles.
type Trace = (inset: number) => void;

// Pinta de una vez un grupo de formas del mismo color.
type Paint = (
  ctx: CanvasRenderingContext2D,
  color: string,
  trace: Trace,
  shine?: () => void, // trazado del brillo de Retro
) => void;

const paintClassic: Paint = (ctx, color, trace) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  trace(2);
  ctx.fill();
};

const paintNeon: Paint = (ctx, color, trace) => {
  ctx.save();
  ctx.beginPath();
  trace(3);
  // interior tenue
  ctx.globalAlpha *= 0.25;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
  // contorno luminoso
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.stroke();
  ctx.restore();
};

const paintRetro: Paint = (ctx, color, trace, shine) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  trace(1);
  ctx.fill();
  if (!shine) return;
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath();
  shine();
  ctx.fill();
};

// Lo que usa una skin dibujada con formas, sin la hoja de sprites.
type Art = {
  paint: Paint;
  colors: Record<BlockColor, string>;
  damaged: string; // el gris que ya recibió un golpe
  detail: string; // refuerzo y grieta de los grises
  edge: string; // borde inferior de la franja: el techo
  edgeGlow: number;
  paddle: string;
  cap: string;
  ball: string;
};

type Skin = {
  name: string;
  background: string;
  band: string;
  art: Art | null; // null: se dibuja con la hoja de sprites
};

// En el orden del selector.
const SKINS = {
  clasico: {
    name: "Clásico",
    background: "#000000",
    band: "#1c1c1c",
    art: {
      paint: paintClassic,
      colors: {
        red: "#e02020",
        yellow: "#f0d000",
        green: "#20b830",
        cyan: "#0098e8",
        magenta: "#9028e0",
        hotpink: "#f07000",
        gray: "#a0a0a0",
      },
      damaged: "#606060",
      detail: "#000000",
      edge: "#707070",
      edgeGlow: 0,
      paddle: "#e8e8e8",
      cap: "#e02020",
      ball: "#ffffff",
    },
  },
  neon: {
    name: "Neon",
    background: "#03030a",
    band: "#0b0b1a",
    art: {
      paint: paintNeon,
      colors: {
        red: "#ff1744",
        yellow: "#fff200",
        green: "#39ff14",
        cyan: "#00e5ff",
        magenta: "#c23bff",
        hotpink: "#ff9100",
        gray: "#e0e0ff",
      },
      damaged: "#8c8cc0",
      detail: "#e0e0ff",
      edge: "#00f0ff",
      edgeGlow: 12,
      paddle: "#00f0ff",
      cap: "#ff2bd6",
      ball: "#ffffff",
    },
  },
  retro: {
    name: "Retro",
    background: "#1a1a25",
    band: "#262636",
    art: {
      paint: paintRetro,
      colors: {
        red: "#b5655d",
        yellow: "#c9ad68",
        green: "#7f9c70",
        cyan: "#6797ab",
        magenta: "#8b74a6",
        hotpink: "#c28258",
        gray: "#94929c",
      },
      damaged: "#62616d",
      detail: "#2a2a36",
      edge: "#4c4c68",
      edgeGlow: 0,
      paddle: "#c8c0ac",
      cap: "#a4584f",
      ball: "#e6dfca",
    },
  },
  pixel: {
    name: "Pixel art",
    background: "#10102a",
    band: "#1c1c3c",
    art: null,
  },
} satisfies Record<string, Skin>;

type SkinId = keyof typeof SKINS;

const SKIN_IDS = Object.keys(SKINS) as SkinId[];
const DEFAULT_SKIN: SkinId = "clasico";

// Para ENGINES: la barra del reproductor cambia de skin con estos datos.
export const ARKANOID_SKINS = SKIN_IDS.map((id) => ({
  id,
  name: SKINS[id].name,
}));

// ── Dibujo con formas ─────────────────────────────────────────────────────────
function traceRects(
  ctx: CanvasRenderingContext2D,
  rects: Rect[],
  inset: number,
) {
  for (const { x, y, w, h } of rects) {
    ctx.rect(x + inset, y + inset, w - 2 * inset, h - 2 * inset);
  }
}

// Refuerzo de los grises enteros y grieta de los golpeados.
function drawGrayDetails(
  ctx: CanvasRenderingContext2D,
  color: string,
  blocks: Block[],
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const { x, y, w, h, hits } of blocks) {
    if (hits === GRAY_HITS) {
      ctx.rect(x + 8, y + 8, w - 16, h - 16);
      continue;
    }
    ctx.moveTo(x + w * 0.34, y + 3);
    ctx.lineTo(x + w * 0.5, y + h * 0.4);
    ctx.lineTo(x + w * 0.42, y + h * 0.6);
    ctx.lineTo(x + w * 0.6, y + h - 3);
    ctx.moveTo(x + w * 0.5, y + h * 0.4);
    ctx.lineTo(x + w * 0.72, y + h * 0.55);
  }
  ctx.stroke();
}

function drawBlockShapes(
  ctx: CanvasRenderingContext2D,
  art: Art,
  blocks: Block[],
) {
  const groups = new Map<string, Block[]>();
  for (const block of blocks) {
    if (!block.alive) continue;
    const damaged = block.color === "gray" && block.hits < GRAY_HITS;
    const color = damaged ? art.damaged : art.colors[block.color];
    const group = groups.get(color);
    if (group) group.push(block);
    else groups.set(color, [block]);
  }

  for (const [color, group] of groups) {
    art.paint(
      ctx,
      color,
      (inset) => traceRects(ctx, group, inset),
      () => {
        for (const { x, y, w } of group) ctx.rect(x + 1, y + 1, w - 2, 5);
      },
    );
  }

  drawGrayDetails(
    ctx,
    art.detail,
    blocks.filter((block) => block.alive && block.color === "gray"),
  );
}

// El bloque roto se parte en trozos que se separan, encogen y se apagan.
function shardsOf({ x, y, w, h, elapsed }: Explosion): Rect[] {
  const progress = elapsed / EXPLOSION_DURATION;
  const cellW = w / SHARD_COLUMNS;
  const cellH = h / SHARD_ROWS;
  const shardW = (cellW - 2) * (1 - progress);
  const shardH = (cellH - 2) * (1 - progress);
  return Array.from({ length: SHARD_COLUMNS * SHARD_ROWS }, (_, i) => {
    // Del centro del bloque al centro del trozo.
    const dx = ((i % SHARD_COLUMNS) + 0.5) * cellW - w / 2;
    const dy = (Math.floor(i / SHARD_COLUMNS) + 0.5) * cellH - h / 2;
    const spread = 1 + progress * SHARD_SPREAD;
    return {
      x: x + w / 2 + dx * spread - shardW / 2,
      y: y + h / 2 + dy * spread - shardH / 2,
      w: shardW,
      h: shardH,
    };
  });
}

function drawShards(
  ctx: CanvasRenderingContext2D,
  art: Art,
  explosions: Explosion[],
) {
  for (const explosion of explosions) {
    const shards = shardsOf(explosion);
    ctx.save();
    ctx.globalAlpha = 1 - explosion.elapsed / EXPLOSION_DURATION;
    art.paint(ctx, art.colors[explosion.color], () =>
      traceRects(ctx, shards, 0),
    );
    ctx.restore();
  }
}

// Remate, cuerpo y remate, dentro del rectángulo de la paleta.
function drawPaddleShape(
  ctx: CanvasRenderingContext2D,
  art: Art,
  { x, y, w, h }: Rect,
) {
  const caps = [
    { x, y, w: PADDLE_CAP, h },
    { x: x + w - PADDLE_CAP, y, w: PADDLE_CAP, h },
  ];
  const body = { x: x + PADDLE_CAP, y, w: w - 2 * PADDLE_CAP, h };
  // Margen de 1 px como mucho: la pelota rebota en el borde que se ve.
  const paintRects = (color: string, rects: Rect[]) =>
    art.paint(
      ctx,
      color,
      () => traceRects(ctx, rects, 1),
      () => {
        for (const rect of rects)
          ctx.rect(rect.x + 1, rect.y + 1, rect.w - 2, 3);
      },
    );
  paintRects(art.paddle, [body]);
  paintRects(art.cap, caps);
}

function drawBallShape(
  ctx: CanvasRenderingContext2D,
  art: Art,
  { x, y, size }: State["ball"],
) {
  const cx = x + size / 2;
  const cy = y + size / 2;
  art.paint(
    ctx,
    art.ball,
    () => ctx.arc(cx, cy, size / 2 - 1, 0, 2 * Math.PI),
    () => ctx.arc(cx - 2, cy - 2, 2, 0, 2 * Math.PI),
  );
}

function drawBackground(ctx: CanvasRenderingContext2D, skin: Skin) {
  ctx.fillStyle = skin.background;
  ctx.fillRect(0, 0, W, H);
  // Franja vacía que hace de pared superior.
  ctx.fillStyle = skin.band;
  ctx.fillRect(0, 0, W, HUD_HEIGHT);
  if (!skin.art) return;
  ctx.save();
  ctx.fillStyle = skin.art.edge;
  ctx.shadowColor = skin.art.edge;
  ctx.shadowBlur = skin.art.edgeGlow;
  ctx.fillRect(0, HUD_HEIGHT - 2, W, 2);
  ctx.restore();
}

export const createArkanoid: CreateEngine = (canvas, callbacks, options) => {
  const ctx = canvas.getContext("2d")!;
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

  // Teclas de movimiento que están presionadas.
  const pressedKeys = new Set<string>();

  // ── Sonido ──────────────────────────────────────────────────────────────────
  const sounds = {
    bounce: new Audio(`${ASSETS}/ball-bounce.mp3`),
    break: new Audio(`${ASSETS}/break-sound.mp3`),
  };
  const playing = new Set<HTMLAudioElement>(); // copias que están sonando

  // Cada golpe suena en una copia, para que los golpes seguidos no se corten.
  function playSound(name: keyof typeof sounds) {
    const sound = sounds[name].cloneNode() as HTMLAudioElement;
    playing.add(sound);
    sound.onended = () => playing.delete(sound);
    // Si el navegador rechaza la reproducción, el juego sigue sin sonido.
    sound.play().catch(() => playing.delete(sound));
  }

  function stopSounds() {
    for (const sound of playing) sound.pause();
    playing.clear();
  }

  // ── Paleta ──────────────────────────────────────────────────────────────────
  function movePaddleTo(x: number) {
    // Fuera de la partida la paleta no se mueve.
    if (state.screen !== "serve" && state.screen !== "playing") return;
    state.paddle.x = Math.max(0, Math.min(x, W - state.paddle.w));
  }

  function updatePaddle(dt: number) {
    const left = LEFT_KEYS.some((key) => pressedKeys.has(key));
    const right = RIGHT_KEYS.some((key) => pressedKeys.has(key));
    const direction = Number(right) - Number(left);
    movePaddleTo(state.paddle.x + direction * PADDLE_SPEED * dt);
  }

  // ── Pelota ──────────────────────────────────────────────────────────────────
  function stickBallToPaddle() {
    const { ball, paddle } = state;
    ball.x = paddle.x + (paddle.w - ball.size) / 2;
    ball.y = paddle.y - ball.size;
  }

  // Ángulo respecto a la vertical; positivo hacia la derecha, siempre hacia arriba.
  function launchBall(angle: number) {
    const { ballSpeed } = LEVELS[state.level - 1];
    state.ball.vx = ballSpeed * Math.sin(angle);
    state.ball.vy = -ballSpeed * Math.cos(angle);
  }

  function ballOverlaps(rect: Rect) {
    const { ball } = state;
    return (
      ball.x < rect.x + rect.w &&
      ball.x + ball.size > rect.x &&
      ball.y < rect.y + rect.h &&
      ball.y + ball.size > rect.y
    );
  }

  function overlapArea(rect: Rect) {
    const { ball } = state;
    const width =
      Math.min(ball.x + ball.size, rect.x + rect.w) - Math.max(ball.x, rect.x);
    const height =
      Math.min(ball.y + ball.size, rect.y + rect.h) - Math.max(ball.y, rect.y);
    return width * height;
  }

  // Quita un golpe al bloque y, si era el último, lo rompe.
  function damageBlock(block: Block) {
    block.hits -= 1;
    if (block.hits > 0) {
      playSound("bounce");
      return;
    }

    block.alive = false;
    playSound("break");
    const { x, y, w, h, color } = block;
    state.explosions.push({ x, y, w, h, color, elapsed: 0 });
    state.score += color === "gray" ? POINTS_PER_GRAY : POINTS_PER_BLOCK;
  }

  // Golpea como máximo un bloque por cuadro: el que más se encima con la pelota.
  function hitBlocks() {
    const touched = state.blocks.filter(
      (block) => block.alive && ballOverlaps(block),
    );
    if (touched.length === 0) return;

    const block = touched.reduce((best, other) =>
      overlapArea(other) > overlapArea(best) ? other : best,
    );
    damageBlock(block);

    const { ball } = state;
    const depthX =
      ball.vx > 0 ? ball.x + ball.size - block.x : block.x + block.w - ball.x;
    const depthY =
      ball.vy > 0 ? ball.y + ball.size - block.y : block.y + block.h - ball.y;

    // Tiempo que lleva dentro por cada eje: el menor indica la cara que golpeó.
    if (depthX / Math.abs(ball.vx) < depthY / Math.abs(ball.vy)) {
      ball.x = ball.vx > 0 ? block.x - ball.size : block.x + block.w;
      ball.vx = -ball.vx;
    } else {
      ball.y = ball.vy > 0 ? block.y - ball.size : block.y + block.h;
      ball.vy = -ball.vy;
    }
  }

  function bounceOnPaddle() {
    const { ball, paddle } = state;
    // Solo cuando baja, para que no se quede atrapada en la paleta.
    if (ball.vy <= 0) return;
    if (!ballOverlaps(paddle)) return;

    // -1 en el extremo izquierdo, 0 en el centro y 1 en el extremo derecho.
    const distance = ball.x + ball.size / 2 - (paddle.x + paddle.w / 2);
    const reach = (paddle.w + ball.size) / 2;
    const impact = Math.max(-1, Math.min(distance / reach, 1));

    ball.y = paddle.y - ball.size;
    launchBall(impact * MAX_BOUNCE_ANGLE);
    playSound("bounce");
  }

  function resetBall() {
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.screen = "serve";
    stickBallToPaddle();
  }

  function loseLife() {
    state.lives -= 1;
    if (state.lives > 0) {
      resetBall();
    } else {
      state.screen = "lost";
    }
  }

  function serve() {
    // Sin la hoja de sprites no se ve la pelota: no se saca.
    if (state.screen !== "serve" || !loaded) return;
    stickBallToPaddle();
    launchBall(SERVE_ANGLE);
    state.screen = "playing";
  }

  function updateBall(dt: number) {
    if (state.screen === "serve") {
      stickBallToPaddle();
      return;
    }
    if (state.screen !== "playing") return;

    const { ball } = state;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Paredes laterales.
    const maxX = W - ball.size;
    if (ball.x < 0) {
      ball.x = 0;
      ball.vx = Math.abs(ball.vx);
      playSound("bounce");
    } else if (ball.x > maxX) {
      ball.x = maxX;
      ball.vx = -Math.abs(ball.vx);
      playSound("bounce");
    }

    // Techo.
    if (ball.y < HUD_HEIGHT) {
      ball.y = HUD_HEIGHT;
      ball.vy = Math.abs(ball.vy);
      playSound("bounce");
    }

    hitBlocks();
    bounceOnPaddle();

    // La pelota cayó por debajo del área de juego.
    if (ball.y > H) loseLife();
  }

  // ── Partida ─────────────────────────────────────────────────────────────────
  // Pone el nivel n, con la pelota lista para sacar. No toca puntos ni vidas.
  function loadLevel(n: number) {
    const { layout, paddleWidth } = LEVELS[n - 1];
    state.level = n;
    state.blocks = createBlocks(layout);
    state.explosions = [];
    state.paddle.w = paddleWidth;
    state.paddle.x = (W - paddleWidth) / 2;
    resetBall();
  }

  // Deja todo como al principio.
  function resetGame() {
    state.score = 0;
    state.lives = INITIAL_LIVES;
    loadLevel(1);
  }

  // Acción de Espacio o clic, según la pantalla.
  function pressAction() {
    if (state.screen === "serve") serve();
    else if (state.screen === "levelComplete") loadLevel(state.level + 1);
  }

  // ── Actualización ───────────────────────────────────────────────────────────
  // elapsed va en milisegundos, igual que EXPLOSION_DURATION.
  function updateExplosions(dt: number) {
    for (const explosion of state.explosions) explosion.elapsed += dt * 1000;
    state.explosions = state.explosions.filter(
      (e) => e.elapsed < EXPLOSION_DURATION,
    );
  }

  // El nivel se completa hasta que termina la animación del último bloque.
  function checkWin() {
    if (state.screen !== "playing" || state.explosions.length > 0) return;
    if (state.blocks.some((block) => block.alive)) return;
    if (state.level < LEVELS.length) {
      state.lives = Math.min(state.lives + 1, MAX_LIVES);
      state.screen = "levelComplete";
    } else {
      state.screen = "won";
    }
  }

  function update(dt: number) {
    // Antes que la pelota, para que una explosión nueva empiece en su primer cuadro.
    updateExplosions(dt);
    updatePaddle(dt);
    updateBall(dt);
    checkWin();
  }

  // ── Dibujo ──────────────────────────────────────────────────────────────────
  // Puntuación, vidas, nivel y fin de partida los muestra el reproductor.
  function drawFrame(
    target: CanvasRenderingContext2D,
    { sx, sy, sw, sh }: Frame,
    { x, y, w, h }: Rect,
  ) {
    target.drawImage(sheet, sx, sy, sw, sh, x, y, w, h);
  }

  // La hoja no trae cuadros grises: se tiñen los de EXPLOSION_FRAMES.gray en un
  // canvas auxiliar.
  function createGrayExplosionSheet() {
    const frames = EXPLOSION_FRAMES.gray;
    const { sw, sh } = frames[0];
    const createSheet = () => {
      const aux = document.createElement("canvas");
      aux.width = sw * frames.length;
      aux.height = sh;
      return aux;
    };

    // Los cuadros sin teñir, en fila.
    const mask = createSheet();
    const maskCtx = mask.getContext("2d")!;
    frames.forEach((frame, i) =>
      drawFrame(maskCtx, frame, { x: i * sw, y: 0, w: sw, h: sh }),
    );

    const tinted = createSheet();
    const tintedCtx = tinted.getContext("2d")!;
    tintedCtx.drawImage(mask, 0, 0);
    // Cambia tono y saturación, y conserva la luminosidad.
    tintedCtx.globalCompositeOperation = "color";
    tintedCtx.fillStyle = GRAY_TINT;
    tintedCtx.fillRect(0, 0, tinted.width, tinted.height);
    // El relleno también pinta lo transparente: se recorta con la forma original.
    tintedCtx.globalCompositeOperation = "destination-in";
    tintedCtx.drawImage(mask, 0, 0);
    return tinted;
  }

  function drawBlockSprites() {
    for (const block of state.blocks) {
      if (!block.alive) continue;
      const damaged = block.color === "gray" && block.hits < GRAY_HITS;
      const sprite = damaged ? DAMAGED_GRAY_SPRITE : BLOCK_SPRITES[block.color];
      drawFrame(ctx, sprite, block);
    }
  }

  function drawExplosionSprites() {
    for (const explosion of state.explosions) {
      const { color, elapsed } = explosion;
      const frames = EXPLOSION_FRAMES[color];
      const index = Math.floor((elapsed / EXPLOSION_DURATION) * frames.length);
      if (color === "gray") {
        const { sw, sh } = frames[index];
        const { x, y, w, h } = explosion;
        ctx.drawImage(grayExplosionSheet!, index * sw, 0, sw, sh, x, y, w, h);
      } else {
        drawFrame(ctx, frames[index], explosion);
      }
    }
  }

  function drawBallSprite() {
    const { x, y, size } = state.ball;
    drawFrame(ctx, BALL_SPRITE, { x, y, w: size, h: size });
  }

  function drawCenteredText(
    text: string,
    y: number,
    size: number,
    color = "#ffffff",
  ) {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, W / 2, y);
  }

  function drawLevelComplete() {
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(0, HUD_HEIGHT, W, H - HUD_HEIGHT);
    drawCenteredText(`Nivel ${state.level} completado`, 260, 56);
    drawCenteredText(
      options?.touch
        ? "Pulsa A para continuar"
        : "Presiona Espacio o haz clic para continuar",
      380,
      20,
    );
  }

  function render() {
    const skin = SKINS[skinId];
    drawBackground(ctx, skin);
    if (!loaded) return;

    if (skin.art) {
      drawBlockShapes(ctx, skin.art, state.blocks);
      drawShards(ctx, skin.art, state.explosions);
      drawPaddleShape(ctx, skin.art, state.paddle);
      drawBallShape(ctx, skin.art, state.ball);
    } else {
      drawBlockSprites();
      drawExplosionSprites();
      drawFrame(ctx, PADDLE_SPRITE, state.paddle);
      drawBallSprite();
    }

    // Entre el muro más bajo y la paleta.
    if (state.screen === "serve") {
      drawCenteredText(
        options?.touch ? "Pulsa A para sacar" : "ESPACIO o clic para sacar",
        480,
        16,
        "#a0a0c0",
      );
    }
    if (state.screen === "levelComplete") drawLevelComplete();
  }

  // ── Carga de la imagen ──────────────────────────────────────────────────────
  let skinId: SkinId = DEFAULT_SKIN;
  const sheet = new Image();
  let grayExplosionSheet: HTMLCanvasElement | null = null;
  let loaded = false;

  sheet.onload = () => {
    grayExplosionSheet = createGrayExplosionSheet();
    loaded = true;
    render();
  };
  sheet.onerror = () => console.error("No se pudo cargar la hoja de sprites");
  sheet.src = `${ASSETS}/spritesheet-breakout.png`;

  // ── Entrada ─────────────────────────────────────────────────────────────────
  let paused = false;

  // En pausa (también con el modal abierto) o sin partida, la entrada se ignora.
  const ignoresInput = () =>
    paused || state.screen === "won" || state.screen === "lost";

  // Devuelve si la tecla es del juego y entra.
  function press(code: string, repeat = false) {
    if (ignoresInput() || !GAME_KEYS.includes(code)) return false;
    if (code !== "Space") pressedKeys.add(code);
    else if (!repeat) pressAction();
    return true;
  }

  function release(code: string) {
    pressedKeys.delete(code);
  }

  // Centra la paleta en x, en coordenadas del canvas.
  function aim(x: number) {
    if (ignoresInput()) return;
    movePaddleTo(x - state.paddle.w / 2);
  }

  function onKeyDown(e: KeyboardEvent) {
    // Los atajos del navegador no se capturan.
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (press(e.code, e.repeat)) e.preventDefault();
  }

  function onKeyUp(e: KeyboardEvent) {
    release(e.code);
  }

  // Si la ventana pierde el foco no llega el keyup.
  function onBlur() {
    pressedKeys.clear();
  }

  // El centro de la paleta sigue al ratón, aunque el cursor salga del canvas.
  function onMouseMove(e: PointerEvent) {
    // Un toque fuera del juego (el mando, la barra) no mueve la paleta.
    if (e.pointerType === "touch") return;
    // Escala y franja lateral de object-fit: contain.
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / W, rect.height / H);
    if (!scale) return;
    const offsetX = (rect.width - W * scale) / 2;
    aim((e.clientX - rect.left - offsetX) / scale);
  }

  function onMouseDown(e: PointerEvent) {
    if (e.pointerType === "touch" || e.button !== 0 || ignoresInput()) return;
    pressAction();
  }

  // ── Avisos ──────────────────────────────────────────────────────────────────
  let sent: EngineStats | null = null;
  let gameOverSent = false;

  function notify() {
    const { score, level, lives } = state;
    if (
      !sent ||
      sent.score !== score ||
      sent.level !== level ||
      sent.lives !== lives
    ) {
      sent = { score, level, lives };
      callbacks.onStats(sent);
    }
    if ((state.screen === "won" || state.screen === "lost") && !gameOverSent) {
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
    update(dt);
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
    pressedKeys.clear();
    stopSounds();
  }

  function resume() {
    if (!paused || destroyed) return;
    paused = false;
    start();
  }

  function restart() {
    if (destroyed) return;
    cancelAnimationFrame(frame);
    resetGame();
    pressedKeys.clear();
    paused = false;
    sent = null;
    gameOverSent = false;
    start();
    render(); // el campo se ve aunque la imagen aún no haya cargado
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
    stopSounds();
    // Si la imagen aún no cargó, que al llegar no dibuje nada.
    sheet.onload = null;
    sheet.onerror = null;
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onBlur);
    window.removeEventListener("pointermove", onMouseMove);
    canvas.removeEventListener("pointerdown", onMouseDown);
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  window.addEventListener("pointermove", onMouseMove);
  canvas.addEventListener("pointerdown", onMouseDown);
  restart();

  return { pause, resume, restart, destroy, setSkin, press, release };
};
