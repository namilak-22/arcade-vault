# Juegos de Arcade Vault

Lista de los juegos del catálogo. Actualízala al implementar o cambiar un juego.

- Los controles están en `README.md`.
- Las reglas para integrar un juego están en `.agents/skills/nuevo-juego/contrato.md`.
- Si esta lista y el código no coinciden, mandan `lib/engines/registry.ts` y la tabla `games`.

## Implementados

| Juego         | Id              | Categoría | Motor en `lib/engines/` | Spec                                  | Origen                                                         |
| ------------- | --------------- | --------- | ----------------------- | ------------------------------------- | -------------------------------------------------------------- |
| ROCAS         | `rocas`         | SHOOTER   | `asteroids.ts`          | [05](../specs/05-juego-asteroids.md)     | `references/started-games/01-asteroids`                        |
| CAÍDA         | `caida`         | PUZZLE    | `tetris.ts`             | [08](../specs/08-juego-caida.md)         | `references/started-games/02-tetris`                           |
| BLOQUE BUSTER | `bloque-buster` | ARCADE    | `arkanoid.ts`           | [09](../specs/09-juego-bloque-buster.md) | `references/started-games/03-arkanoid`                         |
| SERPENTINA    | `serpentina`    | ARCADE    | `snake.ts`              | [10](../specs/10-juego-serpentina.md)    | Desde cero; sprites en `references/source-assets/snake-assets` |

Todos usan un canvas de 800 × 600 y se juegan con teclado o, en el celular, con controles táctiles: botones en ROCAS y CAÍDA, arrastre en BLOQUE BUSTER y deslizamiento en SERPENTINA.

### Particularidades

- **ROCAS:** 3 vidas. Incluye la Bomba Nova. Tiene skins (Clásico, Neon, Retro y Vectorial; por defecto, Clásico). Vectorial es el aspecto de líneas blancas del original.
- **CAÍDA:** sin vidas. Se elige el nivel inicial, del 1 al 10. Tiene power-ups y skins (Clásico, Neon, Retro, Pastel y Pixel art; por defecto, Clásico).
- **BLOQUE BUSTER:** empieza con 3 vidas, con un máximo de 5. Tiene 5 niveles, admite ratón y usa sonido. Tiene skins (Clásico, Neon, Retro y Pixel art; por defecto, Clásico). Pixel art usa los sprites definidos en `arkanoid-sprites.ts`; las otras tres se dibujan con formas. Los assets están en `public/assets/bloque-buster/`.
- **SERPENTINA:** sin vidas. La velocidad sube cada 5 frutas, hasta el nivel 10. Tiene skins (Clásico, Neon y Retro; por defecto, Clásico). Los sprites se definen en `snake-sprites.ts` y los assets están en `public/assets/serpentina/`.

## Pendientes

Tienen fila en la tabla `games`, pero están inactivos y sin motor. No aparecen en la app.

| Juego       | Id            | Categoría |
| ----------- | ------------- | --------- |
| GLOTÓN      | `gloton`      | ARCADE    |
| INVASORES   | `invasores`   | SHOOTER   |
| RANARIA     | `ranaria`     | ARCADE    |
| DUELO PIXEL | `duelo-pixel` | VERSUS    |
