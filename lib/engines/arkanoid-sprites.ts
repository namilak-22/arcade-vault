// Porte de references/started-games/03-arkanoid/assets/spritesheet.js.
// Solo datos: el servidor también importa este módulo.

export type Frame = { sx: number; sy: number; sw: number; sh: number };

export type BlockColor =
  "gray" | "red" | "yellow" | "cyan" | "magenta" | "hotpink" | "green";

const block = (sx: number, sy: number): Frame => ({ sx, sy, sw: 32, sh: 16 });

export const PADDLE_SPRITE: Frame = { sx: 32, sy: 112, sw: 162, sh: 14 };
export const BALL_SPRITE: Frame = { sx: 32, sy: 32, sw: 16, sh: 16 };

export const BLOCK_SPRITES: Record<BlockColor, Frame> = {
  gray: block(32, 288),
  red: block(32, 176),
  yellow: block(32, 240),
  cyan: block(32, 192),
  magenta: block(32, 224),
  hotpink: block(32, 256),
  green: block(32, 208),
};

// El bloque gris que ya recibió un golpe.
export const DAMAGED_GRAY_SPRITE: Frame = block(64, 288);

// Siete cuadros de desmoronamiento en fila, uno detrás de otro.
const explosionRow = (sy: number): Frame[] =>
  Array.from({ length: 7 }, (_, i) => block(160 + i * 32, sy));

export const EXPLOSION_FRAMES: Record<BlockColor, Frame[]> = {
  red: explosionRow(176),
  cyan: explosionRow(192),
  green: explosionRow(208),
  magenta: explosionRow(224),
  yellow: explosionRow(240),
  hotpink: explosionRow(256),
  gray: explosionRow(176), // la hoja no trae cuadros grises: el motor tiñe estos
};

export const EXPLOSION_DURATION = 350; // ms
