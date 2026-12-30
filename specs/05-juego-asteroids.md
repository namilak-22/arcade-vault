# SPEC 05 — Primer juego real: Asteroids

> **Status:** Implementado
> **Depends on:** SPEC 01
> **Date:** 2026-12-30
> **Objective:** Hacer jugable ROCAS en el reproductor portando el Asteroids de `references/started-games/01-asteroids` a un motor TypeScript.

**Estados válidos:** `Borrador`, `En revisión`, `Aprobado`, `Implementado`, `Obsoleto`.

---

## Contexto

- El juego original está en `references/started-games/01-asteroids/game.js`. Su `CLAUDE.md` explica el ciclo de vida del estado y las reglas de los power-ups.
- `game.js` usa variables globales y un canvas de 800×600. No quita sus listeners ni detiene su bucle.
- El reproductor (`components/game-player.tsx`) simula la partida de los 8 juegos con un temporizador.
- Antes de escribir código hay que leer las guías que pide `AGENTS.md`. Están en `node_modules/next/dist/docs/app/`:
  - `getting-started/server-and-client-components.md`.
  - `guides/preserving-ui-state.md`.
  - `api-reference/config/next-config-js/cacheComponents.md`.

Este spec cambia estos puntos del SPEC 01, que no se edita:

| SPEC 01                                             | Desde este spec, en ROCAS                 |
| --------------------------------------------------- | ----------------------------------------- |
| La puntuación y el nivel suben con un temporizador. | Los da el motor del juego.                |
| Las vidas se quedan en 3.                           | Bajan al chocar.                          |
| Las vidas se ven en la barra como `♥`.              | Se ven en el canvas como iconos de nave.  |
| El modal de fin se abre solo con `FIN`.             | También se abre al perder la última vida. |
| El texto largo de ROCAS menciona OVNIs.             | Se quita esa frase.                       |

Los otros 7 juegos no cambian.

## Scope

**In:**

- Motor de Asteroids en TypeScript, con las mismas reglas, controles y aspecto que el original.
- Contrato mínimo de motor de juego y registro de motores por id.
- Canvas dentro del CRT del reproductor para ROCAS.
- Límite de tamaño del CRT según el alto de la ventana.
- Puntuación y nivel del motor en la barra del reproductor.
- Vidas dibujadas en el canvas con los iconos de nave del original.
- Pausa real con botón, tecla `P` y pausa automática al ocultar la pestaña.
- Fin de partida con el modal actual y guardado en `av_scores`.
- Aviso `NECESITAS UN TECLADO` en pantallas táctiles.
- Quitar la frase de los OVNIs en `lib/games.ts`.

**Fuera de alcance (para futuros specs):**

- Tetris y Arkanoid.
- Controles táctiles y mando.
- OVNIs y estrella fugaz.
- Sonido.
- Puntuaciones en Supabase.
- Mostrar las puntuaciones guardadas.
- Actualizar `best` y `plays` del catálogo.
- Recolorear el juego con el tema neón.
- Configurar un test runner.

## Data model

No hay persistencia nueva. Las puntuaciones usan `saveScore` con `game: "rocas"`.

```ts
// lib/engines/types.ts
export type EngineStats = { score: number; level: number; lives?: number }; // Tetris no tiene vidas

export type EngineCallbacks = {
  onStats: (stats: EngineStats) => void;
  onGameOver: (score: number) => void;
};

export type GameEngine = {
  pause: () => void;
  resume: () => void;
  restart: () => void; // partida nueva, sin pausa
  destroy: () => void; // detiene el bucle y quita los listeners
};

export type CreateEngine = (
  canvas: HTMLCanvasElement,
  callbacks: EngineCallbacks,
) => GameEngine;

// Cada juego declara el tamaño de su canvas.
export type EngineDefinition = {
  create: CreateEngine;
  width: number;
  height: number;
  livesInCanvas?: boolean; // la barra no muestra las vidas
};

// lib/engines/asteroids.ts — exporta createAsteroids: CreateEngine.
// lib/engines/registry.ts — exporta ENGINES: Partial<Record<string, EngineDefinition>>.
// Su única clave es "rocas": { create: createAsteroids, width: 800, height: 600, livesInCanvas: true }.
```

Convenciones:

- Un juego es jugable si su id está en `ENGINES`.
- `components/game-player.tsx` es dueño del estado de pausa, de la tecla `P` y del evento `visibilitychange`. El motor solo expone `pause()` y `resume()`.
- La barra oculta las vidas si el motor no informa `lives` o si su definición tiene `livesInCanvas`. ROCAS cumple lo segundo y sigue informando `lives`.
- `onStats` se llama al crear, al reiniciar y cuando cambia alguno de los tres valores. No se llama en cada fotograma.
- `onGameOver` se llama una vez por partida, después del último `onStats`.
- Todo el estado del juego vive dentro de `createAsteroids`. No hay variables mutables a nivel de módulo.

## Implementation plan

Cada paso deja la aplicación ejecutable.

1. Crear `lib/engines/types.ts`.
2. Crear `lib/engines/asteroids.ts` con las constantes, las utilidades y las clases `Bullet`, `Asteroid`, `Ship`, `Particle` y `Pickup`. Las clases reciben el contexto y las teclas como parámetros.
3. Añadir `createAsteroids` con el estado, la partida nueva y los niveles.
4. Añadir la actualización, las colisiones y los power-ups.
5. Añadir el dibujo, con los iconos de vidas de `drawLifeIcon`.
6. Añadir el teclado, el bucle, `pause`, `resume`, `restart`, `destroy` y los dos avisos.
7. Crear `lib/engines/registry.ts`.
8. Crear `components/game-canvas.tsx`: monta el canvas con el tamaño del registro, crea el motor en un efecto y lo destruye en el cleanup. Añadir sus estilos a `app/globals.css`. Incluir el límite de tamaño del CRT.
9. En `components/game-player.tsx`, usar el canvas en los juegos con motor y conectar la barra. El temporizador y la arena simulada quedan para el resto.
10. Conectar `PAUSA`, `FIN`, `JUGAR DE NUEVO` y el fin de partida con el motor.
11. Añadir la tecla `P` y la pausa al ocultar la pestaña.
12. Añadir el aviso de teclado y sus estilos. El aviso se diseña con `/frontend-design`.
13. Quitar la frase de los OVNIs en `lib/games.ts`.

## Comportamiento que hay que respetar

**Reglas del juego**

- Física, velocidades, tiempos, puntos, vidas y colisiones son los de `game.js`.
- Los controles son `←`, `→`, `↑`, `Espacio` y `B`.
- Las reglas de `levelKills`, `dropAt`, `novaDropAt` y `novaLevel` se conservan.
- La Bomba Nova se conserva al morir. El Disparo Triple se pierde.

**Dibujo**

- El canvas de ROCAS mide 800×600 y ocupa todo `crt-screen`, que ya es 4:3.
- Un canvas con otra proporción se centra sin deformarse.
- En los juegos con motor, el ancho de `.crt` se limita según el alto de la ventana (`dvh`), sin perder el 4:3 de la pantalla.
- El CRT limitado queda centrado. La barra conserva su ancho.
- A 1440×780, la navegación, la barra y el canvas se ven completos sin desplazarse.
- Las líneas de barrido y la viñeta del CRT quedan por encima del canvas.
- El canvas dibuja las vidas arriba a la derecha, con `drawLifeIcon` y en la misma posición que `game.js`.
- El canvas deja de dibujar puntuación, nivel y el texto de `GAME OVER`.
- El canvas sigue dibujando `DISPARO TRIPLE`, `NOVA [B]` y la cuenta atrás de los ítems.

**Fin de partida**

- Al perder la última vida se abre el modal con la puntuación final.
- `Espacio` ya no reinicia la partida.
- `FIN` pausa el motor y abre el modal con la puntuación actual.
- `JUGAR DE NUEVO` llama a `restart()`.

**Pausa**

- `PAUSA` y `P` alternan entre pausa y juego, y muestran el panel `EN PAUSA` actual.
- Al ocultar la pestaña, la partida se pausa y sigue pausada al volver.
- Al reanudar, el tiempo transcurrido en pausa no cuenta.
- `P` no hace nada con el modal abierto.

**Teclado**

- El motor solo captura teclas y llama a `preventDefault` mientras la partida está en curso y sin pausa.
- Con el modal abierto se pueden escribir espacios y mover el cursor en el nombre.
- Durante la partida, `Espacio` no activa el botón que se haya pulsado antes.
- Al pausar se olvidan las teclas mantenidas y las pulsaciones pendientes.

**Estado entre rutas**

- Al salir de la ruta se destruye el motor.
- Al volver empieza una partida nueva, sin pausa y sin modal.

**Pantallas táctiles**

- Se detectan con `(hover: none) and (pointer: coarse)`.
- El servidor y el primer render asumen que hay teclado, con `useSyncExternalStore`, como `useUser()`.
- El motor no se crea hasta conocer el valor del navegador.
- El aviso sustituye al juego: no se crea el motor.
- `PAUSA` y `FIN` quedan deshabilitados. `SALIR` funciona.

## Acceptance criteria

**Build**

- [ ] `npm run build` termina sin errores.
- [ ] `npm run lint` termina sin errores.
- [ ] La consola no muestra errores ni avisos de hidratación al recargar `/juegos/rocas/jugar`.

**Partida**

- [ x] `/juegos/rocas/jugar` empieza con 4 asteroides grandes, puntuación 0, nivel 01 y 3 iconos de nave en el canvas.
- [ x] La barra de ROCAS no muestra el dato `Vidas`.
- [ x] Destruir un asteroide grande suma 20, uno mediano 50 y uno pequeño 100 en la barra.
- [ x] Chocar quita un icono de nave del canvas y la nave reaparece parpadeando.
- [ x] Destruir todos los asteroides sube el nivel a 02 y aparecen 5 grandes.
- [ x] Recoger el ítem cian dispara 3 balas y muestra `DISPARO TRIPLE` con su cuenta atrás.
- [ x] Con `NOVA [B]` visible, pulsar `B` destruye todos los asteroides y suma sus puntos.
- [ x] El canvas no muestra puntuación, nivel ni `GAME OVER`.
- [ x] A 1440×780, la barra y el canvas completo se ven sin desplazarse, y el canvas mantiene el 4:3.

**Pausa y fin**

- [x] `PAUSA` y `P` congelan y reanudan la partida.
- [x] Cambiar de pestaña y volver deja la partida en pausa.
- [x] Tras pulsar `PAUSA` y `REANUDAR` con el ratón, `Espacio` dispara y no vuelve a pausar.
- [x] Perder las 3 vidas abre el modal con la misma puntuación que la barra.
- [x] En el nombre del modal se pueden escribir `P` y espacios.
- [x] Guardar añade a `av_scores` una entrada con `game: "rocas"` y la puntuación final.
- [x] `JUGAR DE NUEVO` deja puntuación 0, 3 iconos de nave y nivel 01.

**Navegación y resto**

- [x] Pulsar `SALIR` y volver a entrar empieza de cero.
- [x] Tras entrar y salir varias veces, un choque quita un single icono de nave y el modal no se abre solo.
- [x] Fuera del reproductor, las flechas y `Espacio` desplazan la página.
- [x] Emulando un dispositivo táctil aparece `NECESITAS UN TECLADO` y no hay canvas.
- [x] `/juegos/caida/jugar` sigue con la simulación anterior.
- [x] El detalle de ROCAS no menciona OVNIs.
- [x] `references/` no tiene cambios.

## Decisions

- **Sí:** publicar el juego como ROCAS, que ya tiene id y portada. **No:** renombrarlo ni añadir un noveno juego.
- **Sí:** portar a un módulo TypeScript. **No:** iframe ni envolver el JavaScript original.
- **Sí:** contrato y registro de motores mínimos, pensando en Tetris y Arkanoid. **No:** un `if` por id.
- **Sí:** `lives` opcional y tamaño de canvas por juego. Tetris usa 300×600 y no tiene vidas; Arkanoid usa 800×600.
- **Sí:** `lib/engines/`. **No:** `lib/games/`, que chocaría en nombre con `lib/games.ts`.
- **Sí:** puntuación y nivel en la barra de la plataforma. **No:** duplicarlos en el canvas.
- **Sí:** vidas en el canvas, para conservar los iconos de nave del juego. **No:** `♥` en la barra para ROCAS.
- **Sí:** modal de la plataforma al terminar. **No:** el overlay de `GAME OVER`.
- **Sí:** pausa real con `P` y al ocultar la pestaña.
- **Sí:** aspecto vectorial original.
- **Sí:** limitar el CRT por el alto de la ventana. **No:** ocupar siempre todo el ancho, porque corta el juego en portátiles.
- **Sí:** aviso de teclado sin arrancar el juego. **No:** controles táctiles en este spec.
- **Sí:** el texto de ROCAS deja de prometer OVNIs, porque el juego no los tiene.

## Riesgos

| Riesgo                                                                          | Mitigación                                                           |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Con `cacheComponents` quedan bucles o listeners duplicados al volver a la ruta. | `destroy()` en el cleanup del efecto, con su criterio de aceptación. |
| El porte cambia sin querer una regla del juego.                                 | Portar clase por clase y comparar con el original en el navegador.   |
| Una tableta con teclado ve el aviso y no puede jugar.                           | Se acepta; se revisará con los controles táctiles.                   |
| Un botón con el foco reacciona a `Espacio`.                                     | Quitar el foco al pulsarlo, con su criterio de aceptación.           |
| El canvas escalado se ve pequeño o poco nítido.                                 | Se acepta; el escalado por densidad de píxeles queda para otro spec. |

## Qué **no** incluye este spec

- Otros juegos.
- Controles táctiles.
- OVNIs, estrella fugaz ni sonido.
- Puntuaciones en Supabase.
- Cambios de aspecto en el juego.

Cada uno, si llega, va en su propio spec.
