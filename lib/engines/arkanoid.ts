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

// ── Colores ───────────────────────────────────────────────────────────────────
const FIELD_COLOR = "#10102a";
const BAND_COLOR = "#1c1c3c";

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

export const createArkanoid: CreateEngine = (canvas, callbacks) => {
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

  function drawBackground() {
    ctx.fillStyle = FIELD_COLOR;
    ctx.fillRect(0, 0, W, H);
    // Franja vacía que hace de pared superior.
    ctx.fillStyle = BAND_COLOR;
    ctx.fillRect(0, 0, W, HUD_HEIGHT);
  }

  function drawBlocks() {
    for (const block of state.blocks) {
      if (!block.alive) continue;
      const damaged = block.color === "gray" && block.hits < GRAY_HITS;
      const sprite = damaged ? DAMAGED_GRAY_SPRITE : BLOCK_SPRITES[block.color];
      drawFrame(ctx, sprite, block);
    }
  }

  function drawExplosions() {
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

  function drawBall() {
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
    drawCenteredText("Presiona Espacio o haz clic para continuar", 380, 20);
  }

  function render() {
    drawBackground();
    if (!loaded) return;

    drawBlocks();
    drawExplosions();
    drawFrame(ctx, PADDLE_SPRITE, state.paddle);
    drawBall();

    // Entre el muro más bajo y la paleta.
    if (state.screen === "serve") {
      drawCenteredText("ESPACIO o clic para sacar", 480, 16, "#a0a0c0");
    }
    if (state.screen === "levelComplete") drawLevelComplete();
  }

  // ── Carga de la imagen ──────────────────────────────────────────────────────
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

  function onKeyDown(e: KeyboardEvent) {
    if (ignoresInput()) return;
    // Los atajos del navegador no se capturan.
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!GAME_KEYS.includes(e.code)) return;
    e.preventDefault();
    if (e.code !== "Space") pressedKeys.add(e.code);
    else if (!e.repeat) pressAction();
  }

  function onKeyUp(e: KeyboardEvent) {
    pressedKeys.delete(e.code);
  }

  // Si la ventana pierde el foco no llega el keyup.
  function onBlur() {
    pressedKeys.clear();
  }

  // El centro de la paleta sigue al ratón, aunque el cursor salga del canvas.
  function onMouseMove(e: MouseEvent) {
    if (ignoresInput()) return;
    // Escala y franja lateral de object-fit: contain.
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / W, rect.height / H);
    if (!scale) return;
    const offsetX = (rect.width - W * scale) / 2;
    const x = (e.clientX - rect.left - offsetX) / scale;
    movePaddleTo(x - state.paddle.w / 2);
  }

  function onMouseDown(e: MouseEvent) {
    if (e.button !== 0 || ignoresInput()) return;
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
    window.removeEventListener("mousemove", onMouseMove);
    canvas.removeEventListener("mousedown", onMouseDown);
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  window.addEventListener("mousemove", onMouseMove);
  canvas.addEventListener("mousedown", onMouseDown);
  restart();

  return { pause, resume, restart, destroy };
};
