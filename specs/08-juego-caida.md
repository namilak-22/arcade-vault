# SPEC 08 — Juego: CAÍDA

> **Status:** Implementado
> **Depends on:** SPEC 05, SPEC 06, SPEC 07
> **Date:** 2026-12-31
> **Objective:** Hacer jugable CAÍDA, un port del Tetris de referencia, con su leaderboard.

**Estados válidos:** `Borrador`, `En revisión`, `Aprobado`, `Implementado`, `Obsoleto`.

---

## Contexto

- Reglas de integración: `.agents/skills/nuevo-juego/contrato.md`. Es parte de este spec.
- Origen: `references/started-games/02-tetris/` (`game.js`, `index.html`, `style.css`). No usa imágenes ni sonidos.
- Donde el README del original y el código difieran, manda el código. La única diferencia vista es el nombre de carpeta `03-tetris/` en el README, que no afecta al port.
- Fila del catálogo: `caida`, existente e inactiva. Ya tiene textos y portada (`.cover-tetro`), y sus textos no prometen nada que el port no haga.
- Antes de escribir código hay que leer las guías que pide `AGENTS.md`.

Cambios respecto a specs anteriores:

| Antes                                            | Desde este spec                                          |
| ------------------------------------------------ | -------------------------------------------------------- |
| La barra empieza con 3 vidas en cualquier juego. | Las vidas iniciales las declara cada juego en `ENGINES`. |
| Ningún juego tiene pantalla previa a la partida. | CAÍDA muestra un selector de nivel dentro del canvas.    |
| La barra solo tiene `PAUSA`, `FIN` y `SALIR`.    | Un juego con skins añade el botón `SKIN` en la barra.     |

## Scope

**In:**

- Motor en `lib/engines/tetris.ts` (`createTetris`) y su clave `caida` en `ENGINES`.
- Selector de nivel inicial (1–10) dentro del canvas.
- Las 7 piezas estándar, los cinco power-ups y el comodín.
- Las cuatro skins del original (Retro, Neon, Pastel y Pixel art), solo en tema oscuro, con Neon por defecto.
- Botón de skin en la barra del reproductor, con la preferencia en `localStorage`.
- Vidas iniciales opcionales en `EngineDefinition`.
- Migración que activa la fila `caida`.
- Puntuaciones y rankings con lo que ya existe.
- Controles y migración en `README.md`.

**Fuera de alcance (para futuros specs):**

- Controles táctiles y mando.
- Protección contra trampas.
- Sonido.
- El tema claro y su switch.
- Mejor combo y líneas máximas del original.
- La tuerca. El código queda preparado, con su probabilidad en 0.

## Data model

No hay tablas ni columnas nuevas. Las puntuaciones usan `saveScore` con `gameId: "caida"`.

```ts
// lib/engines/types.ts
export type EngineDefinition = {
  create: CreateEngine;
  width: number;
  height: number;
  lives?: number; // vidas con las que empieza la barra; sin valor, el juego no tiene vidas
  skins?: { id: string; name: string }[]; // sin valor, la barra no tiene botón de skin
  defaultSkin?: string;
};

export type GameEngine = {
  // pause, resume, restart y destroy, como hasta ahora
  setSkin?: (id: string) => void; // cambia el aspecto y redibuja, también en pausa
};

// lib/engines/registry.ts
rocas: { create: createAsteroids, width: 800, height: 600, lives: 3 },
caida: { create: createTetris, width: 800, height: 600, skins: TETRIS_SKINS, defaultSkin: "neon" },
```

```sql
update public.games set active = true where id = 'caida';
```

La preferencia de skin no va a la base. La guarda el reproductor en `localStorage`, clave `av_caida_skin`, con `retro`, `neon`, `pastel` o `pixel`.

## Reglas del juego

Las de `references/started-games/02-tetris/game.js`: tablero, piezas, probabilidades, rotación con desplazamientos, limpieza de líneas, comodín, power-ups, puntuación, niveles, velocidad, pieza fantasma y aparición. Sus cifras no se repiten aquí.

- **Objetivo:** hacer la máxima puntuación antes de que una pieza nueva no quepa.
- **Puntuación:** como el original, multiplicada por el nivel actual también cuando se empieza en un nivel alto. La puntuación se limita a 9999999.
- **Niveles:** el nivel sube desde el inicial según las líneas limpiadas, como en el original.
- **Vidas:** no tiene. `onStats` no informa `lives`.
- **Fin de partida:** derrota cuando la pieza nueva colisiona al aparecer. No hay victoria.

### Selector inicial (nivel y skin)

Es una excepción acordada a «quitar pantallas de inicio» del contrato.

- Aparece al crear el motor y en cada `restart()`.
- Muestra «NIVEL INICIAL» con el número elegido, una muestra de los bloques de las 7 piezas con la skin actual y la ayuda `← →` nivel, `ESPACIO` empezar.
- `←` y `→` cambian el nivel entre 1 y 10, sin dar la vuelta en los extremos.
- `Espacio` o `Enter` empiezan la partida. No vale una pulsación repetida por mantener la tecla.
- Mientras se mantenga la tecla con la que se empezó, no hay hard drop.
- No corre la gravedad. La pausa y `FIN` funcionan igual que en partida: `FIN` abre el modal con 0.
- La barra muestra puntuación 0 y el nivel elegido, y se actualiza al cambiarlo.
- El primer valor es 1. Después queda marcado el último elegido, mientras no se salga de la ruta. No se guarda en `localStorage`.

### Skins

- El botón `SKIN: NOMBRE` está en la barra del reproductor, antes de `PAUSA`.
- Cada clic pasa a la siguiente: Retro, Neon, Pastel, Pixel art, y vuelve a Retro.
- Funciona en el selector de nivel, en partida y en pausa. El cambio se ve al momento.
- El botón suelta el foco al pulsarlo, para que `Espacio` no lo repita.
- En táctil está deshabilitado, como `PAUSA`.
- El reproductor guarda la preferencia y se la pasa al motor con `setSkin`. El motor no usa `localStorage`.
- Si falta o no es una de las cuatro, se usa Neon.
- Si `localStorage` falla, la elección dura mientras no se recargue la página.
- La skin no cambia reglas ni puntuación.

### Lo que se quita del original

- Pantalla de inicio, menú de pausa, pantalla de game over y sus botones.
- `P` y `Escape` dentro del juego. La pausa es de la plataforma.
- Récords, nombre del jugador, combo y líneas máximas.
- Panel HTML, selector de skin HTML (lo sustituye el botón de la barra), switch de tema y todo acceso a `document` y `localStorage`.

## Controles

| Tecla     | En el selector    | En la partida            |
| --------- | ----------------- | ------------------------ |
| `←` `→`   | Cambiar el nivel  | Mover la pieza           |
| `↑` o `X` | —                 | Rotar en sentido horario |
| `↓`       | —                 | Bajar una fila           |
| `Espacio` | Empezar           | Caída instantánea        |
| `Enter`   | Empezar           | —                        |
| `P`       | Pausar y reanudar | Pausar y reanudar        |

- La entrada se procesa en `keydown` y conserva la repetición de teclas del sistema, como el original. No se copia el sondeo por fotograma de `asteroids.ts`.
- Sin pausa y sin terminar la partida, se capturan con `preventDefault` solo las teclas que actúan en esa fase: en el selector `←`, `→`, `Espacio` y `Enter`; en la partida `←`, `→`, `↑`, `↓`, `X` y `Espacio`. `P` es de la plataforma.
- Con `Cmd`, `Ctrl` o `Alt` la tecla no se captura.

## Pantalla

- Canvas de 800×600.
- Tablero de 300×600 centrado, en `x = 250`, con fondo, rejilla y borde dibujados en el canvas. El fondo es el `--canvas-bg` de la skin en `style.css`.
- Panel a la derecha del tablero: `LÍNEAS` y `SIGUIENTE` (cuadro de 120×120).
- La izquierda queda vacía.
- Textos en `monospace`, como en `asteroids.ts`. El borde del tablero y los rótulos usan el acento Neon `#00f0ff` de `style.css`.
- Paleta, bloques, rejilla, iconos, fantasma y color de la barra de Congelar: los de la skin elegida en `SKINS`, en tema oscuro.
- El borde del tablero y los rótulos no cambian con la skin. Tampoco el resto del sitio.
- La barra de Congelar mide como máximo el ancho del tablero, no el del canvas.
- El selector de nivel se dibuja sobre el tablero.
- La barra del reproductor muestra puntuación, nivel y el botón de skin, sin vidas.
- `components/keyboard-notice.tsx` no cambia: sus flechas y barra espaciadora ya sirven.

## Implementation plan

Cada paso deja la aplicación ejecutable. Hasta la migración el juego responde 404: los pasos anteriores se comprueban con build y lint.

1. Añadir `lives?` a `EngineDefinition`, declarar `lives: 3` en `rocas` y construir en `components/game-player.tsx` el estado inicial de la barra a partir de `ENGINES[game.id]`, en lugar de `INITIAL_RUN` fijo.
2. Añadir `skins?`, `defaultSkin?` y `setSkin?`, el botón de skin en `components/game-player.tsx` y la preferencia en `lib/skin.ts`.
3. Crear `lib/engines/tetris.ts` con las constantes, las skins, las piezas y el estado.
4. Añadir las reglas, la gravedad y los power-ups.
5. Añadir el dibujo del tablero con las cuatro skins, el panel y el selector de nivel.
6. Añadir la entrada, el bucle, `pause`, `resume`, `restart`, `destroy`, `setSkin` y los dos avisos.
7. Registrar el motor en `ENGINES`.
8. Escribir la migración, mostrarla, esperar confirmación y aplicarla. Desde aquí se puede jugar.
9. Actualizar `README.md`: en «Juegos», CAÍDA y sus controles (ROCAS ya no es el único); en «Preparar Supabase», la migración nueva.

## Acceptance criteria

**Build**

- [x] `npm run build` termina sin errores.
- [x] `npx eslint app components lib` termina sin errores.
- [x] La consola no muestra errores ni avisos de hidratación en `/juegos/caida/jugar`.

**Selector**

- [x] Al entrar aparece el selector con nivel 1 y no cae ninguna pieza.
- [x] `←` y `→` cambian el nivel entre 1 y 10, y la barra muestra el mismo.
- [x] `Espacio` y `Enter` empiezan la partida en el nivel elegido.
- [x] Mantener `Espacio` al empezar no deja caer la primera pieza.
- [x] Tras `JUGAR DE NUEVO` aparece el selector con el último nivel marcado.
- [x] `FIN` en el selector abre el modal con 0.

**Skins y pausa**

- [x] Sin preferencia guardada, o con un valor no válido, se usa Neon.
- [x] El botón de la barra recorre las cuatro skins en el selector, en partida y en pausa, y el cambio se ve al momento.
- [x] La skin elegida se mantiene tras `JUGAR DE NUEVO` y tras recargar la página, sin errores de hidratación.
- [x] Tras pulsar el botón, `Espacio` no vuelve a cambiar la skin.
- [x] ROCAS no muestra el botón de skin.

**Juego**

- [x] La partida empieza con puntuación 0, 0 líneas y sin vidas en la barra.
- [x] La pieza se mueve, rota (con desplazamiento junto a la pared) y baja con las teclas de la tabla; al mantenerlas se repiten.
- [x] La caída instantánea suma 2 puntos por celda y `↓` suma 1 por fila.
- [x] Limpiar 1, 2, 3 y 4 líneas suma 100, 300, 500 y 800 por el nivel.
- [x] Cada 10 líneas sube el nivel y la caída se acelera.
- [x] La fantasma marca dónde aterriza la pieza y `SIGUIENTE` muestra la que sale después.
- [x] La tuerca no sale.
- [x] Bomba, Rayo, Tinte y Gravedad hacen lo que hacen en el original y ninguno queda fijo en el tablero.
- [x] Congelar detiene la caída 5 s con su barra, y se puede seguir moviendo.
- [x] Una fila con un comodín y un solo hueco se limpia.
- [x] Cuando la pieza nueva no cabe, se abre el modal.

**Plataforma**

- [x] `PAUSA`, `P` y cambiar de pestaña detienen la partida; al reanudar no salta, y Congelar conserva el tiempo que le quedaba.
- [x] Al terminar se abre el modal con la puntuación de la barra.
- [x] En el nombre del modal se pueden escribir `P`, `X` y espacios.
- [x] `FIN` abre el modal y `JUGAR DE NUEVO` empieza de cero.
- [x] Tras entrar y salir varias veces, cada pulsación actúa una sola vez.
- [x] Fuera del reproductor, las flechas y `Espacio` desplazan la página.
- [x] Emulando un dispositivo táctil aparece el aviso, no hay canvas y la barra no muestra vidas.

**Catálogo y leaderboard**

- [x] CAÍDA aparece en inicio, biblioteca y salón.
- [x] Guardar crea una fila en `scores` con `game_id = 'caida'`.
- [x] El detalle y el salón muestran la fila sin recargar, con `best` y `plays` al día.

**Sin regresiones**

- [x] ROCAS se juega y guarda como antes, y su barra muestra 3 vidas, también en táctil.
- [x] `references/` no tiene cambios.

## Decisions

- **Sí:** activar la fila `caida`, que ya describe este juego. **No:** crear otra fila.
- **Sí:** conservar los power-ups. **No:** la tuerca, por ahora.
- **Sí:** selector de nivel antes de cada partida. **No:** solo al entrar, ni siempre nivel 1.
- **Sí:** puntos multiplicados por el nivel como en el original, para premiar el riesgo. **No:** multiplicador contado desde 1.
- **Sí:** las cuatro skins del original, con un botón en la barra y preferencia guardada. **No:** skin fija ni selector dentro del canvas.
- **Sí:** solo tema oscuro, como el sitio. **No:** switch claro/oscuro.
- **Sí:** la pausa es el panel de la plataforma. **No:** pausa dibujada por el motor.
- **Sí:** skins declaradas en `ENGINES`. **No:** condicionar `game-player.tsx` por el id del juego.
- **Sí:** tablero centrado con panel lateral. **No:** leyenda de teclas en el canvas.
- **Sí:** vidas iniciales en `ENGINES`. **No:** condicionar `game-player.tsx` por el id del juego.
- **Sí:** ignorar atajos con `Cmd`, `Ctrl` o `Alt`, para no bloquear los del navegador.

## Riesgos

| Riesgo                                                                    | Mitigación                                      |
| ------------------------------------------------------------------------- | ----------------------------------------------- |
| Empezar en nivel 10 da 10 veces más puntos por línea en un ranking común. | Aceptado: es la regla del original.             |
| La tecla que confirma el selector provoca una caída instantánea.          | Ignorar la repetición y exigir soltar la tecla. |
| Los iconos emoji cambian de aspecto según el sistema.                     | Aceptado, igual que en el original.             |

## Qué **no** incluye este spec

- Otros juegos.
- Sonido, controles táctiles y tema claro.

Cada uno, si llega, va en su propio spec.
