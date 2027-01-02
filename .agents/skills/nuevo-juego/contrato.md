# Contrato de un juego en Arcade Vault

Un juego se integra con tres piezas: un motor en `lib/engines/`, su clave en `ENGINES` y una fila activa en la tabla `games`.

## Archivos de referencia

| Archivo                          | Qué define                                  |
| -------------------------------- | ------------------------------------------- |
| `lib/engines/types.ts`           | Contrato del motor.                         |
| `lib/engines/asteroids.ts`       | Implementación de referencia.               |
| `lib/engines/registry.ts`        | Juegos jugables, con el tamaño del canvas.  |
| `components/game-player.tsx`     | Barra, pausa, tecla `P`, modal y guardado.  |
| `components/game-canvas.tsx`     | Crea y destruye el motor.                   |
| `components/touch-controls.tsx`  | Mando táctil: cruceta, `A`, `B` y skins.     |
| `app/juegos/[id]/jugar/actions.ts` | Server Action `saveScore`.                |
| `lib/catalog.ts`                 | Lectura del catálogo (vista `game_stats`).  |
| `lib/leaderboard.ts`             | Lectura de los rankings.                    |

## Motor

- El id del juego es el mismo en `ENGINES`, `games.id` y `scores.game_id`.
- Todo el estado vive dentro de la función `createX`. No hay variables mutables de módulo.
- El servidor también importa los motores (`registry.ts` lo usan `actions.ts` y `page.tsx`). Nada de `window`, `document`, `Audio`, `Image` ni `localStorage` fuera de `createX`, tampoco en constantes: rompe el build y el guardado.
- `onStats` se llama al crear, al reiniciar y cuando cambia la puntuación, el nivel o las vidas. No en cada fotograma.
- `onGameOver` se llama una vez por partida, después del último `onStats`. Ganar también termina así.
- `score` es un entero de 0 a 9999999. `saveScore` rechaza lo demás.
- `lives` nunca es negativo. Un juego sin vidas no informa `lives`.
- Las teclas se capturan, con `preventDefault`, solo con la partida en curso y sin pausa. La tecla `P` es de la plataforma.
- `pause()` olvida las teclas mantenidas y las pulsaciones pendientes. Al reanudar, el tiempo en pausa no cuenta.
- `restart()` empieza una partida nueva, sin pausa.
- `destroy()` cancela el bucle y quita todos los listeners, también los del ratón. La ruta se oculta sin desmontarse (`cacheComponents`), así que un listener olvidado se duplica.
- Lo que no usa la barra se dibuja en el canvas.

## Controles táctiles

Son obligatorios: todo juego se juega también con el dedo, en un celular en vertical, con el **mando estándar** del spec 11 (`specs/11-juegos-en-celular.md`): cruceta, botones `A` y `B`, y las skins en el pie. La forma es igual en todos; el juego declara en `ENGINES` qué envía cada control y el motor responde. No se crean controles, gestos ni estilos por juego.

El agente `mobile-porter` revisa esta parte en un navegador real y corrige lo que falle.

### `touch` en `ENGINES`

Es obligatorio y son solo datos, porque el servidor también lo importa (`TouchControls` en `types.ts`):

| Campo       | Qué declara                                                                        |
| ----------- | ---------------------------------------------------------------------------------- |
| `dpad`      | El `code` de `up`, `down`, `left` y `right`. Sin valor, la dirección se ve apagada. |
| `diagonals` | Dos direcciones a la vez. Solo si el juego lo necesita (girar y empujar).          |
| `repeat`    | La cruceta repite (170 ms y luego cada 50 ms). Solo si el teclado también repite.  |
| `a`, `b`    | `code` y `label` (hasta 6 caracteres). Sin valor, el botón se ve apagado.          |

- Los `code` son los mismos `KeyboardEvent.code` que usa el motor, sin repetir entre controles.
- `A` es la acción principal y `B` la secundaria. No repiten.
- Si un juego no cabe en cruceta y dos botones, es un cambio de la plataforma y necesita su propio spec.

### El motor

- Los gestos del navegador (zoom, selección, menú) los bloquea la plataforma: el juego no hace nada.
- `press(code, repeat)` y `release(code)` son obligatorios y usan la misma lógica que `keydown` y `keyup`, con las mismas fases. En pausa o sin partida no hacen nada. El teclado los llama; los controles táctiles no generan eventos de teclado falsos.
- Si ninguna acción dura mientras se mantiene, `release` no hace nada.
- Tocar el juego o el mando no cuenta como ratón. Un motor que use el ratón escucha `pointermove` y `pointerdown` e ignora `pointerType === "touch"`: el navegador emula el ratón al tocar cualquier botón, también fuera del juego.
- `create` recibe `options.touch`. Solo cambia los textos del canvas: en táctil hablan de la cruceta, `A` y `B`, no de teclas ni de ratón.
- Los símbolos como `◀` y `▶` llevan `\uFE0E`, para que iOS no los dibuje como emoji.

La vibración (al bajar las vidas y al terminar), la pantalla completa y el aviso de girar el teléfono los pone la plataforma.

## Canvas

- El tamaño se declara en `ENGINES`. La pantalla del CRT es 4:3; otra proporción se centra sin deformarse (`object-fit: contain` en `.game-canvas`).
- Con ratón o puntero, convierte las coordenadas teniendo en cuenta la escala y las franjas de `object-fit: contain`.

## Skins

Todo juego ofrece al menos tres skins en este orden: **Clásico** (`clasico`, por defecto), **Neon** (`neon`) y **Retro** (`retro`). Puede tener más. Un spec puede incluirlas, o el agente `skin-designer` las añade después de implementar el juego.

- Nombres cortos: el pie del mando reparte el ancho en columnas iguales. A 360 px caben hasta 5 skins, con palabras de hasta 7 letras (más en juegos con menos skins).
- El motor declara sus skins, exporta `<JUEGO>_SKINS` para `ENGINES` (`skins` y `defaultSkin: "clasico"`) y devuelve `setSkin`. `tetris.ts` es la referencia del patrón.
- El selector (botón `SKIN` en escritorio, pie del mando en táctil) y la preferencia guardada ya los pone la plataforma. El motor no usa `localStorage`.
- La skin elegida vive dentro de `createX`, se conserva en `restart()` y `setSkin` redibuja también en pausa.
- Una skin solo cambia lo visual, nunca reglas, tamaños ni puntuación.

## Al portar

Quita lo que ya hace la plataforma:

- Marcadores de puntuación, nivel y vidas.
- Pantallas de inicio, pausa y fin, y sus botones.
- Pausa con `P`, `Escape`, `blur` o `visibilitychange`. Un `blur` que solo olvida las teclas mantenidas se conserva.
- Reinicio desde el teclado al terminar.
- Nombre del jugador, récords y preferencias en `localStorage`.

Además:

- Las esperas que son parte de la jugabilidad, como el saque o el paso de nivel, se conservan.
- Si el marcador quitado ocupaba parte del campo (por ejemplo, hacía de techo), el spec decide la nueva geometría.
- Los elementos que se mueven al canvas pueden no caber en el tamaño original: el spec fija el nuevo, como al añadir la pieza siguiente junto a un tablero.
- Los scripts auxiliares de globales pasan a módulos TypeScript.
- El ratón, igual que el teclado, se ignora en pausa y con la partida terminada.
- Los controles táctiles del original se sustituyen por el mando estándar: el spec dice qué envía cada control.
- Si el original depende de la repetición de teclas del sistema (mover una pieza al mantener), se conserva.
- `document.getElementById` y los elementos HTML fuera del canvas desaparecen. Lo que mostraban y siga haciendo falta se dibuja en el canvas.
- Las variables globales pasan dentro de `createX`.
- Las reglas, velocidades, tiempos y puntos del original se conservan, salvo lo que diga el spec.

## Assets y sonido

- Copia imágenes y sonidos a `public/assets/<id>/`. `references/` no se sirve ni se modifica, salvo `references/juegos.md`.
- `create` es síncrono: el motor carga los assets y `destroy()` debe ser seguro a mitad de la carga.
- El sonido se detiene en `pause()` y en `destroy()`. Un `play()` rechazado por el navegador no puede romper la partida.

## Catálogo

Cada juego lleva una migración en `supabase/migrations/`.

- **Fila existente:** `update public.games set active = true where id = '<id>';`. Si `short` o `long` prometen algo que el juego no hace, corrígelos en la misma migración.
- **Fila nueva:** `insert` con todas las columnas y `active = true`. `sort_order` libre; `cat` y `color` dentro de los valores de sus `check`. `cover` es una clase `.cover-*` nueva en `app/globals.css`, diseñada con `/frontend-design`.

Orden:

1. Registrar el motor en `ENGINES`. Un juego activo sin motor deja `JUGAR` en 404.
2. Escribir el SQL, mostrarlo y **esperar la confirmación del usuario**. Avisar de que cualquier despliegue que use la misma base mostrará el juego aunque aún no tenga su motor.
3. Aplicarlo con `mcp__supabase__apply_migration`.
4. Nombrar el archivo con la versión que devuelve `mcp__supabase__list_migrations`.

Los tipos de `lib/supabase/database.types.ts` se regeneran solo si cambia el esquema.

## Leaderboard

No hacen falta tablas, acciones ni consultas nuevas. Con la clave en `ENGINES` y la fila activa:

- El modal guarda en `scores` con `saveScore`.
- El detalle muestra el top 10 y `/salon` el top 12, filtrados por `game_id`.
- `best` y `plays` se calculan en `game_stats`.

## Puntos que revisar en cada juego

Si un spec anterior ya los generalizó, manda el código.

| Dónde                                    | Qué revisar                                                                                                                       |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `lives` en `lib/engines/registry.ts`     | Vidas que muestra la barra antes del primer `onStats`. Un juego sin vidas no lo declara.                              |
| `references/juegos.md`                   | Lista los juegos implementados y los pendientes. Añade el nuevo o muévelo a «Implementados».                                      |
| `README.md`, sección «Juegos»            | Nombra los juegos con motor, resume qué controles comparten y detalla los de cada uno. Añade el nuevo.                            |
| `README.md`, sección «Preparar Supabase» | Lista las migraciones por nombre (añade la nueva) y dice «Catálogo de 8 juegos» (cambia con una fila nueva).                      |
