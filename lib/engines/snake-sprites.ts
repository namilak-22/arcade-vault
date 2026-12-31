// Recortes de public/assets/serpentina/fruits.png, tomados de
// references/source-assets/snake-assets/sprites.js con los nombres corregidos.
// Solo datos: el servidor también importa este módulo.

export type Frame = { sx: number; sy: number; sw: number; sh: number };

// Todas las frutas están en la fila central de la hoja.
const fruit = (sx: number, sw: number): Frame => ({ sx, sy: 136, sw, sh: 160 });

export const FRUIT_SPRITES = {
  apple: fruit(34, 110),
  banana: fruit(186, 150),
  pineapple: fruit(378, 110),
  grapes: fruit(540, 130),
  pumpkin: fruit(712, 130),
  turnip: fruit(894, 110),
  eggplant: fruit(1066, 110),
  strawberry: fruit(1228, 130),
  cherry: fruit(1400, 130),
  carrot: fruit(1582, 110),
  mushroom: fruit(1734, 150),
  broccoli: fruit(1906, 150),
  watermelon: fruit(2068, 170),
  pepper: fruit(2250, 140),
  kiwi: fruit(2432, 130),
  lemon: fruit(2604, 130),
  orange: fruit(2786, 110),
  peach: fruit(2948, 130),
  peanut: fruit(3110, 150),
  raspberry: fruit(3302, 110),
  tomato: fruit(3454, 150),
  bowl: fruit(3637, 130),
};
