# SPEC 08 — Juego: CAÍDA

> **Status:** Aprobado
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

## Scope

**In:**

- Motor en `lib/engines/tetris.ts` (`createTetris`) y su clave `caida` en `ENGINES`.
- Selector de nivel inicial (1–10) dentro del canvas.
- Las 7 piezas estándar, la tuerca, los cinco power-ups y el comodín.
- Aspecto fijo con la skin Neon del original.
- Vidas iniciales opcionales en `EngineDefinition`.
- Migración que activa la fila `caida`.
- Puntuaciones y rankings con lo que ya existe.
- Controles y migración en `README.md`.

**Fuera de alcance (para futuros specs):**

- Controles táctiles y mando.
- Protección contra trampas.
- Sonido.
- Las skins Retro, Pastel y Pixel art, el tema claro y sus selectores.
- Mejor combo y líneas máximas del original.

## Data model

No hay tablas ni columnas nuevas. Las puntuaciones usan `saveScore` con `gameId: "caida"`.

```ts
// lib/engines/types.ts
export type EngineDefinition = {
  create: CreateEngine;
  width: number;
  height: number;
  lives?: number; // vidas con las que empieza la barra; sin valor, el juego no tiene vidas
};

// lib/engines/registry.ts
rocas: { create: createAsteroids, width: 800, height: 600, lives: 3 },
caida: { create: createTetris, width: 800, height: 600 },
```

```sql
update public.games set active = true where id = 'caida';
```

## Reglas del juego

Las de `references/started-games/02-tetris/game.js`: tablero, piezas, probabilidades, rotación con desplazamientos, limpieza de líneas, comodín, power-ups, puntuación, niveles, velocidad, pieza fantasma y aparición. Sus cifras no se repiten aquí.

- **Objetivo:** hacer la máxima puntuación antes de que una pieza nueva no quepa.
- **Puntuación:** como el original, multiplicada por el nivel actual también cuando se empieza en un nivel alto. La puntuación se limita a 9999999.
- **Niveles:** el nivel sube desde el inicial según las líneas limpiadas, como en el original.
- **Vidas:** no tiene. `onStats` no informa `lives`.
- **Fin de partida:** derrota cuando la pieza nueva colisiona al aparecer. No hay victoria.

### Selector de nivel inicial

Es una excepción acordada a «quitar pantallas de inicio» del contrato.

- Aparece al crear el motor y en cada `restart()`.
- Muestra «NIVEL INICIAL», el número elegido y la ayuda `← →` elegir, `ESPACIO` empezar.
- `←` y `→` cambian el nivel entre 1 y 10, sin dar la vuelta en los extremos.
- `Espacio` o `Enter` empiezan la partida. No vale una pulsación repetida por mantener la tecla.
- Mientras se mantenga la tecla con la que se empezó, no hay hard drop.
- No corre la gravedad. La pausa y `FIN` funcionan igual que en partida: `FIN` abre el modal con 0.
- La barra muestra puntuación 0 y el nivel elegido, y se actualiza al cambiarlo.
- El primer valor es 1. Después queda marcado el último elegido, mientras no se salga de la ruta. No se guarda en `localStorage`.

### Lo que se quita del original

- Pantalla de inicio, menú de pausa, pantalla de game over y sus botones.
- `P` y `Escape` dentro del juego. La pausa es de la plataforma.
- Récords, nombre del jugador, combo y líneas máximas.
- Panel HTML, selector de skin, switch de tema y todo acceso a `document` y `localStorage`.

## Controles

| Tecla     | En el selector    | En la partida            |
| --------- | ----------------- | ------------------------ |
| `←` `→`   | Cambiar el nivel  | Mover la pieza           |
| `↑` o `X` | —                 | Rotar en sentido horario |
| `↓`       | —                 | Bajar una fila |
| `Espacio` | Empezar           | Caída instantánea        |
| `Enter`   | Empezar           | —                        |
| `P`       | Pausar y reanudar | Pausar y reanudar        |

- La entrada se procesa en `keydown` y conserva la repetición de teclas del sistema, como el original. No se copia el sondeo por fotograma de `asteroids.ts`.
- Sin pausa y sin terminar la partida, se capturan con `preventDefault` solo las teclas que actúan en esa fase: en el selector `←`, `→`, `Espacio` y `Enter`; en la partida `←`, `→`, `↑`, `↓`, `X` y `Espacio`. `P` es de la plataforma.
- Con `Cmd`, `Ctrl` o `Alt` la tecla no se captura.

## Pantalla

- Canvas de 800×600.
- Tablero de 300×600 centrado, en `x = 250`, con fondo negro, rejilla y borde dibujados en el canvas.
- Panel a la derecha del tablero: `LÍNEAS` y `SIGUIENTE` (cuadro de 120×120).
- La izquierda queda vacía.
- Textos en `monospace`, como en `asteroids.ts`. El borde del tablero y los rótulos usan el acento Neon `#00f0ff` de `style.css`.
- Paleta, bloques, iconos, fantasma y color de la barra de Congelar: los de `SKINS.neon` en tema oscuro.
- La barra de Congelar mide como máximo el ancho del tablero, no el del canvas.
- El selector se dibuja sobre el tablero.
- La barra del reproductor muestra puntuación y nivel, sin vidas.
- `components/keyboard-notice.tsx` no cambia: sus flechas y barra espaciadora ya sirven.

## Implementation plan

Cada paso deja la aplicación ejecutable. Hasta la migración el juego responde 404: los pasos anteriores se comprueban con build y lint.

1. Añadir `lives?` a `EngineDefinition`, declarar `lives: 3` en `rocas` y construir en `components/game-player.tsx` el estado inicial de la barra a partir de `ENGINES[game.id]`, en lugar de `INITIAL_RUN` fijo.
2. Crear `lib/engines/tetris.ts` con las constantes, las piezas y el estado.
3. Añadir las reglas, la gravedad y los power-ups.
4. Añadir el dibujo del tablero, el panel y el selector.
5. Añadir la entrada, el bucle, `pause`, `resume`, `restart`, `destroy` y los dos avisos.
6. Registrar el motor en `ENGINES`.
7. Escribir la migración, mostrarla, esperar confirmación y aplicarla. Desde aquí se puede jugar.
8. Actualizar `README.md`: en «Juegos», CAÍDA y sus controles (ROCAS ya no es el único); en «Preparar Supabase», la migración nueva.

## Acceptance criteria

**Build**

- [ ] `npm run build` termina sin errores.
- [ ] `npx eslint app components lib` termina sin errores.
- [ ] La consola no muestra errores ni avisos de hidratación en `/juegos/caida/jugar`.

**Selector**

- [ ] Al entrar aparece el selector con nivel 1 y no cae ninguna pieza.
- [ ] `←` y `→` cambian el nivel entre 1 y 10, y la barra muestra el mismo.
- [ ] `Espacio` y `Enter` empiezan la partida en el nivel elegido.
- [ ] Mantener `Espacio` al empezar no deja caer la primera pieza.
- [ ] Tras `JUGAR DE NUEVO` aparece el selector con el último nivel marcado.
- [ ] `FIN` en el selector abre el modal con 0.

**Juego**

- [ ] La partida empieza con puntuación 0, 0 líneas y sin vidas en la barra.
- [ ] La pieza se mueve, rota (con desplazamiento junto a la pared) y baja con las teclas de la tabla; al mantenerlas se repiten.
- [ ] La caída instantánea suma 2 puntos por celda y `↓` suma 1 por fila.
- [ ] Limpiar 1, 2, 3 y 4 líneas suma 100, 300, 500 y 800 por el nivel.
- [ ] Cada 10 líneas sube el nivel y la caída se acelera.
- [ ] La fantasma marca dónde aterriza la pieza y `SIGUIENTE` muestra la que sale después.
- [ ] Sale la tuerca y deja su centro vacío al fijarse.
- [ ] Bomba, Rayo, Tinte y Gravedad hacen lo que hacen en el original y ninguno queda fijo en el tablero.
- [ ] Congelar detiene la caída 5 s con su barra, y se puede seguir moviendo.
- [ ] Una fila con un comodín y un solo hueco se limpia.
- [ ] Cuando la pieza nueva no cabe, se abre el modal.

**Plataforma**

- [ ] `PAUSA`, `P` y cambiar de pestaña detienen la partida; al reanudar no salta, y Congelar conserva el tiempo que le quedaba.
- [ ] Al terminar se abre el modal con la puntuación de la barra.
- [ ] En el nombre del modal se pueden escribir `P`, `X` y espacios.
- [ ] `FIN` abre el modal y `JUGAR DE NUEVO` empieza de cero.
- [ ] Tras entrar y salir varias veces, cada pulsación actúa una sola vez.
- [ ] Fuera del reproductor, las flechas y `Espacio` desplazan la página.
- [ ] Emulando un dispositivo táctil aparece el aviso, no hay canvas y la barra no muestra vidas.

**Catálogo y leaderboard**

- [ ] CAÍDA aparece en inicio, biblioteca y salón.
- [ ] Guardar crea una fila en `scores` con `game_id = 'caida'`.
- [ ] El detalle y el salón muestran la fila sin recargar, con `best` y `plays` al día.

**Sin regresiones**

- [ ] ROCAS se juega y guarda como antes, y su barra muestra 3 vidas, también en táctil.
- [ ] `references/` no tiene cambios.

## Decisions

- **Sí:** activar la fila `caida`, que ya describe este juego. **No:** crear otra fila.
- **Sí:** conservar tuerca y power-ups.
- **Sí:** selector de nivel antes de cada partida. **No:** solo al entrar, ni siempre nivel 1.
- **Sí:** puntos multiplicados por el nivel como en el original, para premiar el riesgo. **No:** multiplicador contado desde 1.
- **Sí:** skin Neon fija, acorde con el sitio. **Sí:** selector de skins se mantenga y en el inicio del juego se pueda elegir el tema en el canvas y que en la pausa igual este el selector del tema, esto a nivel del canvas del juego y que se guarde su preferencia del skin en el local storage.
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
- Sonido, controles táctiles y otras skins.

Cada uno, si llega, va en su propio spec.
