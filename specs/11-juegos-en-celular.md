# SPEC 11 — Jugar en el celular

> **Status:** Implementado
> **Depends on:** SPEC 05, SPEC 08, SPEC 09, SPEC 10
> **Date:** 2027-01-01
> **Objective:** Hacer jugables ROCAS, CAÍDA, BLOQUE BUSTER y SERPENTINA en un celular en vertical, con controles táctiles propios de cada juego.

**Estados válidos:** `Borrador`, `En revisión`, `Aprobado`, `Implementado`, `Obsoleto`.

---

## Contexto

- Hoy, en pantallas táctiles, los 4 juegos muestran `components/keyboard-notice.tsx` y no crean el motor.
- La detección es `useIsTouch()` (`lib/device.ts`), con `(hover: none) and (pointer: coarse)`. No cambia.
- El `mousemove` de BLOQUE BUSTER no sirve para arrastrar con el dedo.
- CAÍDA depende de la repetición de teclas del sistema. ROCAS necesita varias teclas mantenidas a la vez.
- Reglas de integración: `.agents/skills/nuevo-juego/contrato.md`.
- Antes de escribir código hay que leer las guías que pide `AGENTS.md`.

Cambios respecto a specs anteriores, que no se editan:

| Antes (SPEC 05, 08, 09 y 10)                              | Desde este spec                              |
| --------------------------------------------------------- | -------------------------------------------- |
| En táctil aparece `NECESITAS UN TECLADO` y no hay canvas. | El juego arranca y tiene controles táctiles. |
| En táctil `PAUSA`, `FIN` y `SKIN` están deshabilitados.   | Funcionan.                                   |
| Los controles táctiles están fuera de alcance.            | Son obligatorios en todo juego.              |
| Los textos del canvas hablan de teclas.                   | En táctil hablan de toques y gestos.         |

## Scope

**In:**

- Botones táctiles para ROCAS y CAÍDA.
- Arrastre y toque para BLOQUE BUSTER.
- Deslizamiento (swipe) para SERPENTINA.
- Disposición vertical: barra arriba, juego en medio y controles debajo.
- Aviso `GIRA EL TELÉFONO` en horizontal.
- Textos táctiles dentro del canvas.
- Vibración al perder una vida y al terminar.
- Botón de pantalla completa donde el navegador lo permita.
- Eliminar `components/keyboard-notice.tsx` y sus estilos.
- Controles táctiles obligatorios en el contrato de juegos.
- Actualizar `README.md`, `CLAUDE.md` y `references/juegos.md`.

**Fuera de alcance (para futuros specs):**

- Jugar en horizontal.
- Mando físico.
- Autodisparo en ROCAS.
- Rediseñar el canvas de CAÍDA para vertical.
- Personalizar la posición o el tamaño de los controles.
- Interruptor para apagar la vibración.
- Adaptar a celular el resto del sitio (inicio, biblioteca, salón).
- Instalar la app o jugar sin conexión.

## Data model

No hay tablas ni persistencia nueva.

```ts
// lib/engines/types.ts
export type TouchButton = {
  code: string; // el mismo KeyboardEvent.code que usa el motor
  label: string; // lo que se ve y lee el lector de pantalla
  side: "left" | "right";
  repeat?: boolean; // repite mientras se mantiene
};

export type TouchControls =
  | { type: "buttons"; buttons: TouchButton[] }
  | { type: "drag"; tap: string } // code que envía un toque
  | {
      type: "swipe"; // code que envía cada dirección
      codes: { up: string; down: string; left: string; right: string };
    };

export type EngineDefinition = {
  // create, width, height, lives, skins y defaultSkin, como hasta ahora
  touch: TouchControls; // obligatorio
};

export type CreateEngine = (
  canvas: HTMLCanvasElement,
  callbacks: EngineCallbacks,
  options?: { touch: boolean }, // solo cambia los textos del canvas
) => GameEngine;

export type GameEngine = {
  // pause, resume, restart, destroy y setSkin, como hasta ahora
  press: (code: string, repeat?: boolean) => void; // igual que un keydown
  release: (code: string) => void; // igual que un keyup
  aim?: (x: number) => void; // posición horizontal, en coordenadas del canvas
};
```

Convenciones:

- `press` y `release` usan la misma lógica que el teclado, con las mismas fases. En pausa o sin partida no hacen nada.
- Los controles táctiles no generan eventos de teclado falsos.
- La repetición la genera el componente táctil: primera a los 170 ms y luego cada 50 ms.
- `ENGINES` lo importa también el servidor: `touch` son solo datos.
- BLOQUE BUSTER declara `{ type: "drag", tap: "Space" }`.
- SERPENTINA declara `{ type: "swipe" }` con `ArrowUp`, `ArrowDown`, `ArrowLeft` y `ArrowRight`.
- `components/game-player.tsx` no distingue juegos por id.

## Controles táctiles

### ROCAS

| Botón    | Lado      | Tecla                     | Al mantener            |
| -------- | --------- | ------------------------- | ---------------------- |
| `◀` `▶`  | Izquierda | `ArrowLeft`, `ArrowRight` | Sigue girando          |
| `EMPUJE` | Derecha   | `ArrowUp`                 | Sigue empujando        |
| `FUEGO`  | Derecha   | `Space`                   | Un solo tiro por toque |
| `NOVA`   | Derecha   | `KeyB`                    | Una sola vez por toque |

### CAÍDA

| Botón   | Lado      | Tecla                     | En el selector   | En la partida     | Repite |
| ------- | --------- | ------------------------- | ---------------- | ----------------- | ------ |
| `◀` `▶` | Izquierda | `ArrowLeft`, `ArrowRight` | Cambiar el nivel | Mover             | Sí     |
| `▼`     | Izquierda | `ArrowDown`               | —                | Bajar una fila    | Sí     |
| `GIRAR` | Derecha   | `ArrowUp`                 | —                | Rotar             | No     |
| `CAER`  | Derecha   | `Space`                   | Empezar          | Caída instantánea | No     |

### BLOQUE BUSTER

- La paleta va a la posición horizontal del dedo.
- Se puede arrastrar sobre el juego o sobre la zona que hay debajo, para no taparlo.
- Un toque, sin moverse más de 10 px, saca o continúa de nivel. Actúa al levantar el dedo.
- Arrastrar no saca.

### SERPENTINA

- Se desliza sobre el juego o sobre la zona que hay debajo.
- Un giro se envía al superar 24 px, sin esperar a levantar el dedo. Manda el eje con más recorrido.
- Tras cada giro, la medida empieza de nuevo. Un mismo gesto puede encadenar giros.
- La primera dirección válida arranca la partida, como con el teclado.

### Comunes

- Los botones admiten varios dedos a la vez.
- Un botón se suelta al levantar el dedo o si el navegador cancela el toque.
- En los botones y en la zona de juego no hay desplazamiento, zoom, selección de texto ni menú al mantener.
- Pausar, abrir el modal o salir de la ruta suelta todos los botones y detiene la repetición.
- El teclado y el ratón siguen funcionando, por ejemplo en una tableta con teclado.

## Pantalla

- En táctil la barra muestra puntuación, nivel, vidas y los botones. En menos de 480 px de ancho se oculta el nombre del jugador.
- `SKIN` pierde su ancho fijo de 232 px en pantallas estrechas.
- Mientras se juega en táctil se ocultan la navegación, el pie y `crt-bottom`, y se reduce el marco del CRT.
- El canvas sigue siendo de 800×600 y mantiene el 4:3.
- Los controles van debajo del CRT. Cada botón mide al menos 48×48 px.
- A 390×664 y a 360×640, barra, juego y controles se ven completos sin desplazarse.
- Los controles y la barra se diseñan con `/frontend-design`.
- En táctil, en horizontal y con menos de 500 px de alto, aparece `GIRA EL TELÉFONO` y la partida se pausa. Al volver a vertical sigue en pausa.
- Con el modal abierto el aviso no aparece: el teclado del celular puede reducir el alto.
- En escritorio no cambia nada.

### Textos del canvas en táctil

| Juego         | Con teclado                                                       | En táctil                                |
| ------------- | ----------------------------------------------------------------- | ---------------------------------------- |
| ROCAS         | `NOVA [B]`                                                        | `NOVA`                                   |
| CAÍDA         | Ayuda del selector (`← →`, `ESPACIO`)                             | `◀ ▶` nivel, `CAER` empezar              |
| BLOQUE BUSTER | `ESPACIO o clic para sacar` y la indicación al completar un nivel | `Toca para sacar`, `Toca para continuar` |
| SERPENTINA    | `Flechas o WASD para empezar`                                     | `Desliza para empezar`                   |

## Vibración y pantalla completa

**Vibración**

- La hace el reproductor, con `navigator.vibrate`, sin tocar los motores.
- 200 ms cuando bajan las vidas. 400 ms cuando el motor llama a `onGameOver`, también al ganar.
- Al perder la última vida vibra una sola vez, la de 400 ms.
- `FIN`, `JUGAR DE NUEVO` y ganar una vida no vibran.
- Solo en táctil. Si el navegador no la admite (iPhone), no pasa nada.

**Pantalla completa**

- Botón en la barra, solo en táctil y si `document.fullscreenEnabled`.
- En iPhone no aparece, porque Safari no lo permite.
- Alterna entrar y salir. Suelta el foco al pulsarlo.
- Se aplica al documento, para que el modal se siga viendo.
- Al salir de la ruta se sale de la pantalla completa.

## Implementation plan

Cada paso deja la aplicación ejecutable.

1. Añadir `TouchControls` a `lib/engines/types.ts` y `touch` a las 4 entradas de `lib/engines/registry.ts`.
2. Añadir `press?`, `release?`, `aim?` y `options.touch` al contrato, y `press` y `release` a `asteroids.ts` y `tetris.ts`, compartiendo la lógica con el teclado.
3. Añadir `press` y `release` a `arkanoid.ts` y `snake.ts`, y `aim` a `arkanoid.ts`. Hacer obligatorios `press` y `release`.
4. Crear `components/touch-controls.tsx` con el modo de botones y su repetición. Diseñarlo con `/frontend-design`.
5. En `components/game-canvas.tsx`, pasar `touch` al motor.
6. En `components/game-player.tsx`, crear el motor y mostrar los controles en los juegos con `touch.type === "buttons"`, y habilitar sus botones de la barra. Quedan jugables ROCAS y CAÍDA. Los otros dos siguen con el aviso.
7. Añadir el modo de arrastre. Queda jugable BLOQUE BUSTER.
8. Añadir el modo de deslizamiento. Queda jugable SERPENTINA.
9. Borrar `components/keyboard-notice.tsx`, sus estilos y la condición que lo mostraba.
10. Ajustar la disposición vertical en `app/globals.css`.
11. Añadir el aviso de girar el teléfono.
12. Cambiar los textos del canvas en los 4 motores.
13. Añadir la vibración.
14. Añadir el botón de pantalla completa.
15. Actualizar las reglas para juegos nuevos:
    - `.agents/skills/nuevo-juego/contrato.md`: `touch`, `press`, `release`, `aim`, los textos táctiles y quitar la fila de `keyboard-notice.tsx`.
    - `.agents/skills/nuevo-juego/SKILL.md` y `template.md`: pedir los controles táctiles, sacarlos de «fuera de alcance» y cambiar el criterio del aviso.
    - `.claude/agents/game-jam.md` y `.claude/agents/game-planner.md`: el juego se juega también con el dedo, y quitar la referencia a `keyboard-notice.tsx`.
16. Actualizar `README.md` (controles táctiles), `CLAUDE.md` (la línea sobre pantallas táctiles) y `references/juegos.md` («necesitan teclado»).

Los borradores de `specs/game-jam/invasores/` dan por hecho el aviso táctil y «solo teclado». No se editan: antes de aprobar uno, hay que añadirle los controles táctiles.

## Acceptance criteria

Los criterios táctiles se comprueban en la emulación de dispositivo y en un celular real.

**Build**

- [x] `npm run build` termina sin errores.
- [x] `npm run lint` termina sin errores.
- [x] La consola no muestra errores ni avisos de hidratación en los 4 juegos.

**ROCAS**

- [x] `◀` y `▶` giran y `EMPUJE` acelera mientras se mantienen.
- [x] Se puede girar, empujar y disparar a la vez.
- [x] Mantener `FUEGO` dispara una sola vez.
- [x] Con la nova disponible, `NOVA` la usa y el canvas no menciona la tecla `B`.

**CAÍDA**

- [x] En el selector, `◀` y `▶` cambian el nivel y `CAER` empieza, sin dejar caer la primera pieza.
- [x] Mantener `◀`, `▶` o `▼` repite el movimiento.
- [x] `GIRAR` rota una vez por toque y `CAER` hace una sola caída.

**BLOQUE BUSTER**

- [x] La paleta queda bajo el dedo al arrastrar sobre el juego y debajo de él.
- [x] Un toque saca y continúa de nivel, una sola vez.
- [x] Arrastrar no saca.

**SERPENTINA**

- [x] Deslizar en las 4 direcciones gira la serpiente, sin permitir invertirla.
- [x] Un gesto en L hace dos giros seguidos.

**Plataforma**

- [x] En los 4 juegos, `PAUSA`, `FIN`, `JUGAR DE NUEVO`, `SALIR` y `SKIN` funcionan con el dedo.
- [x] El modal permite escribir las iniciales y guardar la puntuación desde el celular.
- [x] En pausa y con el modal abierto, los controles no mueven nada.
- [x] Pausar con un botón mantenido y reanudar no deja la nave girando ni la pieza moviéndose.
- [x] Tocar, mantener o tocar dos veces los controles no desplaza, no amplía ni selecciona texto.
- [x] A 390×664 y a 360×640 se ven barra, juego y controles sin desplazarse, en los 4 juegos.
- [x] En horizontal aparece `GIRA EL TELÉFONO` y la partida queda en pausa.
- [x] Con el teclado del celular abierto en el modal, no aparece `GIRA EL TELÉFONO` y se puede guardar.
- [x] Tras entrar y salir varias veces, cada toque actúa una sola vez.

**Extras**

- [x] Donde existe `navigator.vibrate`, perder una vida y terminar la partida hacen vibrar el celular.
- [x] Donde `document.fullscreenEnabled` es verdadero, el botón entra y sale, y `SALIR` deja la pantalla normal.
- [x] Donde es falso no hay botón, y sin `navigator.vibrate` no hay errores.

**Sin regresiones**

- [x] En escritorio no aparecen controles táctiles y los 4 juegos se manejan como antes.
- [x] `references/` solo cambia en `juegos.md`.

## Decisions

Elegidas por el usuario:

- **Sí:** un solo spec para los 4 juegos. **No:** dividirlo con ROCAS como piloto.
- **Sí:** control distinto según el juego. **No:** botones o gestos iguales en los 4.
- **Sí:** solo vertical. **No:** horizontal.
- **Sí:** controles táctiles obligatorios en juegos futuros. **No:** mantener el aviso de teclado.
- **Sí:** un tiro por toque, para que el ranking sea comparable. **No:** autodisparo.
- **Sí:** la paleta sigue al dedo. **No:** arrastre relativo.
- **Sí:** textos táctiles en el canvas.
- **Sí:** vibración y pantalla completa.

Propuestas en este borrador:

- **Sí:** `press`, `release` y `aim` en el motor. **No:** eventos de teclado falsos, que también llegarían a la plataforma.
- **Sí:** `touch` obligatorio en `ENGINES`, para que TypeScript haga cumplir el contrato. **No:** condicionar por id.
- **Sí:** ocultar la navegación mientras se juega, para ganar alto. `SALIR` sigue visible.
- **Sí:** avisar en horizontal en lugar de mostrar una disposición rota.
- **Sí:** aceptar el tablero pequeño de CAÍDA (unos 135×270 px). **No:** un segundo diseño de canvas.
- **Sí:** repetición a los 170 ms y cada 50 ms; toque de hasta 10 px, giro a los 24 px y botones de 48 px.
- **Sí:** aviso de giro por debajo de 500 px de alto, y ocultar el nombre del jugador por debajo de 480 px de ancho.
- **Sí:** vibrar también al terminar la partida (400 ms), incluso al ganar.
- **Sí:** pantalla completa sobre el documento.

## Riesgos

| Riesgo                                                                  | Mitigación                                                                         |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Un toque genera además eventos de ratón y BLOQUE BUSTER saca dos veces. | Cancelar esos eventos en el control táctil, con su criterio de aceptación.         |
| Un botón se queda pulsado si el toque se cancela.                       | Soltarlo también al cancelarse el toque y al pausar.                               |
| En pantallas bajas no cabe todo.                                        | El CRT se limita por el alto (`dvh`). Por debajo de 360×640 se acepta desplazarse. |
| El tablero de CAÍDA se ve pequeño.                                      | Aceptado. El rediseño queda para otro spec.                                        |
| Los gestos del navegador (volver atrás desde el borde) interrumpen.     | Dejar margen lateral en la zona de juego. Ocultar la pestaña ya pausa la partida.  |

## Qué **no** incluye este spec

- Juego en horizontal, mando físico o autodisparo.
- Rediseño de los canvas.
- El resto del sitio en celular.

Cada uno, si llega, va en su propio spec.
