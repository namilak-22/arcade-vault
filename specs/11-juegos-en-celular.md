# SPEC 11 — Jugar en el celular

> **Status:** Implementado
> **Depends on:** SPEC 05, SPEC 08, SPEC 09, SPEC 10
> **Date:** 2027-01-01
> **Revisado:** 2027-01-02. Un mando táctil estándar (cruceta, `A`, `B` y skins) sustituye a los controles propios de cada juego.
> **Objective:** Hacer jugables todos los juegos en un celular en vertical, con un mismo mando táctil.

**Estados válidos:** `Borrador`, `En revisión`, `Aprobado`, `Implementado`, `Obsoleto`.

Este spec es la norma para la versión móvil de cualquier juego. Para adaptar o revisar uno, sigue «Mando estándar» y «Adaptar un juego».

---

## Contexto

- La detección de pantalla táctil es `useIsTouch()` (`lib/device.ts`), con `(hover: none) and (pointer: coarse)`.
- La primera versión de este spec daba a cada juego un control distinto: botones propios, arrastre o deslizamiento. Los juegos previstos son parecidos y no necesitan más que una cruceta y dos botones.
- Reglas de integración: `.agents/skills/nuevo-juego/contrato.md`.
- Antes de escribir código hay que leer las guías que pide `AGENTS.md`.

Cambios respecto a specs anteriores, que no se editan:

| Antes (SPEC 05, 08, 09 y 10)                              | Desde este spec                             |
| --------------------------------------------------------- | ------------------------------------------- |
| En táctil aparece `NECESITAS UN TECLADO` y no hay canvas. | El juego arranca y tiene un mando táctil.   |
| En táctil `PAUSA`, `FIN` y `SKIN` están deshabilitados.   | Funcionan. Las skins se eligen en el mando. |
| Los controles táctiles están fuera de alcance.            | Son obligatorios en todo juego.             |
| Los textos del canvas hablan de teclas.                   | En táctil hablan de la cruceta, `A` y `B`.  |

## Scope

**In:**

- Un mando estándar, igual en todos los juegos: cruceta, botones `A` y `B` y selector de skin.
- Disposición vertical: barra arriba, juego en medio y mando debajo.
- Aviso `GIRA EL TELÉFONO` en horizontal.
- Textos táctiles dentro del canvas.
- Vibración al perder una vida y al terminar.
- Botón de pantalla completa donde el navegador lo permita.
- Mando obligatorio en el contrato de juegos.
- `README.md`, `CLAUDE.md` y `references/juegos.md`.

**Fuera de alcance (para futuros specs):**

- Gestos: arrastrar o deslizar sobre el juego.
- Más de dos botones de acción.
- Jugar en horizontal.
- Mando físico.
- Autodisparo en ROCAS.
- Rediseñar el canvas de CAÍDA para vertical.
- Personalizar la posición o el tamaño de los controles.
- Interruptor para apagar la vibración.
- Adaptar a celular el resto del sitio (inicio, biblioteca, salón).
- Instalar la app o jugar sin conexión.

## Data model

No hay tablas ni persistencia nueva. La skin se guarda como ya se hacía, con `lib/skin.ts`.

```ts
// lib/engines/types.ts
export type TouchAction = {
  code: string; // el mismo KeyboardEvent.code que usa el motor
  label: string; // la acción, bajo la letra; hasta 6 caracteres
};

export type TouchControls = {
  dpad: { up?: string; down?: string; left?: string; right?: string }; // sin valor, apagada
  diagonals?: boolean; // dos direcciones a la vez; sin él, manda el eje dominante
  repeat?: boolean; // la cruceta repite mientras se mantiene
  a?: TouchAction; // sin valor, el botón se ve apagado
  b?: TouchAction;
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
};
```

Convenciones:

- `press` y `release` usan la misma lógica que el teclado, con las mismas fases. En pausa o sin partida no hacen nada.
- Los controles táctiles no generan eventos de teclado falsos.
- `ENGINES` lo importa también el servidor: `touch` son solo datos.
- `components/game-player.tsx` y `components/touch-controls.tsx` no distinguen juegos por id.

## Mando estándar

```
┌──────────────────────────────┐
│      ▲                       │
│    ◀   ▶                A    │
│      ▼             B   FUEGO │
│                   NOVA       │
│ [CLÁSICO][NEON][RETRO][...]  │
└──────────────────────────────┘
```

La forma y la posición son siempre las mismas. Un juego solo decide qué envía cada control; lo que no usa se ve apagado y no hace nada.

### Asignación

| Juego         | Cruceta                                         | `A`                                 | `B`                               |
| ------------- | ----------------------------------------------- | ----------------------------------- | --------------------------------- |
| ROCAS         | `◀` `▶` giran, `▲` empuja. Con diagonales       | `FUEGO` (`Space`)                   | `NOVA` (`KeyB`)                   |
| CAÍDA         | `◀` `▶` mueven o eligen nivel, `▼` baja. Repite | `GIRAR` (`ArrowUp`)                 | `CAER` (`Space`), también empieza |
| BLOQUE BUSTER | `◀` `▶` mueven la paleta mientras se mantienen  | `SACAR` (`Space`), también continúa | apagado                           |
| SERPENTINA    | Las 4 direcciones                               | apagado                             | apagado                           |

### Reglas para asignar

- Las direcciones van en la cruceta, con las flechas que ya usa el teclado.
- `A` es la acción principal y `B` la secundaria. No hay más.
- Cada `code` aparece una sola vez. Por eso CAÍDA apaga `▲`: rotar ya es `A`.
- `diagonals` solo si el juego necesita dos direcciones a la vez (girar y empujar). Con una serpiente o un tablero por casillas daría dos movimientos.
- `repeat` solo para lo que el teclado repite (mover una pieza). Las direcciones mantenidas (girar una nave, mover una paleta) no lo necesitan.
- `A` y `B` nunca repiten: un toque, una acción.

### Comportamiento

- La cruceta es una sola superficie: se pasa de una dirección a otra sin levantar el dedo. El centro no pulsa nada.
- La repetición la genera el mando: primera a los 170 ms y luego cada 50 ms.
- Admite varios dedos a la vez.
- Un control se suelta al levantar el dedo o si el navegador cancela el toque.
- Pausar, abrir el modal o salir de la ruta suelta todo y detiene la repetición.
- En el mando y sobre el juego no hay desplazamiento, zoom, selección de texto ni menú al mantener.
- iOS no respeta solo el CSS: la cruceta, `A`, `B` y la zona de juego cancelan `touchstart` con `addEventListener` y `{ passive: false }`. No se cancela en lo que se usa con `click` (skins, barra y modal).
- Mientras se juega en táctil, la página entera no permite seleccionar texto ni ampliar con dos toques. El campo de iniciales sigue permitiendo escribir.
- Tocar el juego, el mando o la barra nunca cuenta como ratón.
- El teclado y el ratón siguen funcionando, por ejemplo en una tableta con teclado.

### Skins

- El pie del mando muestra todas las skins que declara el juego, en columnas iguales, con la activa resaltada. Los nombres largos usan dos líneas.
- Un toque la aplica y la guarda, también en pausa.
- En táctil la barra no tiene botón `SKIN`. En escritorio no cambia.
- Un juego sin skins no muestra el pie.
- A 360 px caben hasta 5 skins, con palabras de hasta 7 letras. Más skins o palabras más largas exigen cambiar el pie.

## Adaptar un juego

1. El motor devuelve `press` y `release`, y el teclado los usa.
2. En `ENGINES`, declarar `touch` según «Reglas para asignar».
3. Si el motor usa el ratón, escuchar `pointermove` y `pointerdown` e ignorar `pointerType === "touch"`. Cancelar el toque sobre el juego no basta: al tocar una skin o `PAUSA` el navegador también emula el ratón.
4. Cambiar, con `options.touch`, los textos del canvas que hablen de teclas o ratón.
5. Comprobar los criterios de «Plataforma» en 390×664 y 360×640.

No se crean componentes ni estilos por juego. Si un juego no cabe en cruceta y dos botones, es un cambio de la plataforma y necesita su propio spec.

## Pantalla

- En táctil la barra muestra puntuación, nivel, vidas, pantalla completa, `PAUSA`, `FIN` y `SALIR`. En menos de 480 px de ancho se oculta el nombre del jugador.
- Mientras se juega en táctil se ocultan la navegación, el pie y `crt-bottom`, y se reduce el marco del CRT.
- El canvas sigue siendo de 800×600 y mantiene el 4:3.
- El mando va debajo del CRT. Cruceta de 150 px, botones `A` y `B` de 68 px y skins de al menos 44 px de alto.
- A 390×664 y a 360×640, barra, juego y mando se ven completos sin desplazarse.
- El mando y la barra se diseñan con `/frontend-design`.
- En táctil, en horizontal y con menos de 500 px de alto, aparece `GIRA EL TELÉFONO` y la partida se pausa. Al volver a vertical sigue en pausa.
- Con el modal abierto el aviso no aparece: el teclado del celular puede reducir el alto.
- En menos de 480 px de ancho, el modal de fin apila el campo de iniciales y `GUARDAR PUNTUACIÓN`.
- En táctil el campo de iniciales usa letra de al menos 16 px: con menos, iOS amplía la página al tocarlo.
- En escritorio no cambia nada.

### Textos del canvas en táctil

| Juego         | Con teclado                                                       | En táctil                                      |
| ------------- | ----------------------------------------------------------------- | ---------------------------------------------- |
| ROCAS         | `NOVA [B]`                                                        | `NOVA`                                         |
| CAÍDA         | Ayuda del selector (`← →`, `ESPACIO`)                             | `◀ ▶` nivel, `B` empezar                       |
| BLOQUE BUSTER | `ESPACIO o clic para sacar` y la indicación al completar un nivel | `Pulsa A para sacar`, `Pulsa A para continuar` |
| SERPENTINA    | `Flechas o WASD para empezar`                                     | `Pulsa una dirección para empezar`             |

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

La versión móvil ya existía. La revisión se hace así:

1. Reescribir este spec.
2. Cambiar `TouchControls` en `types.ts`, las 4 entradas de `registry.ts`, `components/touch-controls.tsx` (diseñado con `/frontend-design`) y `components/game-player.tsx`.
3. Quitar `aim` del contrato y cambiar los textos del canvas.
4. Ajustar los estilos en `app/globals.css`.
5. Actualizar el contrato y la skill `nuevo-juego`, los agentes, `README.md`, `CLAUDE.md` y `references/juegos.md`.

Los borradores de `specs/game-jam/invasores/` dan por hecho «solo teclado». No se editan: antes de aprobar uno, hay que añadirle su `touch`.

## Acceptance criteria

Los criterios táctiles se comprueban en la emulación de dispositivo y en un celular real. Tras la revisión del 2027-01-02, los marcados se han comprobado en emulación (Chrome) o no se ven afectados; el usuario probó en un iPhone el mando, sus gestos y el guardado.

**Build**

- [x] `npm run build` termina sin errores.
- [x] `npm run lint` termina sin errores.
- [x] La consola no muestra errores ni avisos de hidratación en los 4 juegos.

**Mando**

- [x] Los 4 juegos muestran la misma cruceta, `A` y `B` en la misma posición.
- [x] Los controles sin uso se ven apagados.
- [x] Se pasa de una dirección a otra sin levantar el dedo, y el centro no pulsa nada.
- [x] El pie muestra todas las skins del juego; un toque la aplica, también en pausa, y se conserva al recargar.
- [x] En táctil la barra no tiene botón `SKIN`.

**ROCAS**

- [x] En diagonal, la cruceta gira y empuja a la vez, y `A` dispara al mismo tiempo.
- [ ] Mantener `A` dispara una sola vez.
- [ ] Con la nova disponible, `B` la usa y el canvas no menciona la tecla `B`.

**CAÍDA**

- [x] En el selector, `◀` y `▶` cambian el nivel y `B` empieza, sin dejar caer la primera pieza.
- [x] Mantener `◀`, `▶` o `▼` repite el movimiento.
- [x] `A` rota una vez por toque, aunque se mantenga.
- [ ] `B` hace una sola caída.

**BLOQUE BUSTER**

- [x] `◀` y `▶` mueven la paleta mientras se mantienen.
- [x] `A` saca.
- [ ] `A` continúa de nivel.
- [x] Tocar el juego, las skins o `PAUSA` no saca ni mueve la paleta.
- [x] En un celular real, ir de `◀` a `▶` deslizando el pulgar no activa el gesto de volver atrás.

**SERPENTINA**

- [x] La cruceta gira la serpiente en las 4 direcciones.
- [x] Pulsar entre dos brazos envía una sola dirección.

**Plataforma**

- [x] `PAUSA`, `FIN` y `JUGAR DE NUEVO` funcionan con el dedo.
- [x] `SALIR` funciona con el dedo.
- [x] En un iPhone, tocar el campo de iniciales no amplía la página.
- [x] A 360 y 390 px de ancho el modal se ve completo, con el campo y `GUARDAR PUNTUACIÓN` dentro.
- [x] El modal permite escribir las iniciales y guardar la puntuación desde el celular.
- [x] En pausa y con el modal abierto, el mando no mueve nada.
- [x] Pausar con una dirección mantenida y reanudar no deja nada pulsado.
- [x] Tocar, mantener o tocar dos veces los controles no desplaza, no amplía ni selecciona texto.
- [x] A 390×664 y a 360×640 se ven barra, juego y mando sin desplazarse, en los 4 juegos.
- [x] En horizontal aparece `GIRA EL TELÉFONO` y la partida queda en pausa.
- [x] Con el teclado del celular abierto en el modal, no aparece `GIRA EL TELÉFONO` y se puede guardar.
- [x] Tras entrar y salir varias veces, cada toque actúa una sola vez.

**Extras** (sin cambios en esta revisión)

- [x] Donde existe `navigator.vibrate`, perder una vida y terminar la partida hacen vibrar el celular.
- [x] Donde `document.fullscreenEnabled` es verdadero, el botón entra y sale, y `SALIR` deja la pantalla normal.
- [x] Donde es falso no hay botón, y sin `navigator.vibrate` no hay errores.

**Sin regresiones**

- [x] En escritorio no aparece el mando y la barra conserva `SKIN`.
- [x] En escritorio los 4 juegos se manejan como antes.

## Decisions

Elegidas por el usuario:

- **Sí:** un mando estándar, igual en todos los juegos. **No:** controles distintos según el juego.
- **Sí:** quitar el arrastre y el deslizamiento. **No:** mantenerlos como extra.
- **Sí:** `A` y `B` siempre en el mismo sitio, con su acción debajo y apagados si no se usan. **No:** ocultarlos.
- **Sí:** todas las skins a la vista en el pie del mando. **No:** un botón que alterna.
- **Sí:** solo vertical. **No:** horizontal.
- **Sí:** controles táctiles obligatorios en juegos futuros.
- **Sí:** un tiro por toque, para que el ranking sea comparable. **No:** autodisparo.
- **Sí:** textos táctiles en el canvas.
- **Sí:** vibración y pantalla completa.

Propuestas:

- **Sí:** `press` y `release` en el motor. **No:** eventos de teclado falsos, que también llegarían a la plataforma.
- **Sí:** `touch` obligatorio en `ENGINES`, para que TypeScript haga cumplir el contrato. **No:** condicionar por id.
- **Sí:** diagonales y repetición como datos de cada juego.
- **Sí:** ocultar la navegación mientras se juega, para ganar alto. `SALIR` sigue visible.
- **Sí:** avisar en horizontal en lugar de mostrar una disposición rota.
- **Sí:** aceptar el tablero pequeño de CAÍDA (unos 135×270 px). **No:** un segundo diseño de canvas.
- **Sí:** vibrar también al terminar la partida (400 ms), incluso al ganar.
- **Sí:** pantalla completa sobre el documento.

## Riesgos

| Riesgo                                                                                                   | Mitigación                                                                                 |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Tocar el juego genera eventos de ratón y BLOQUE BUSTER saca o salta.                                     | Cancelarlos sobre la zona de juego, con su criterio de aceptación.                         |
| Un control se queda pulsado si el toque se cancela.                                                      | Soltarlo también al cancelarse el toque y al pausar.                                       |
| BLOQUE BUSTER es más difícil: la paleta ya no sigue al dedo.                                             | Aceptado, por tener un único mando.                                                        |
| En pantallas bajas no cabe todo.                                                                         | El CRT se limita por el alto (`dvh`). Por debajo de 360×640 se acepta desplazarse.         |
| El gesto de volver atrás del navegador interrumpe al deslizar el pulgar por la cruceta, cerca del borde. | Por comprobar en un celular real. Si ocurre, separar la cruceta del borde.                 |
| iOS amplía o selecciona al tocar repetido o mantener; la emulación no lo reproduce.                      | Cancelar `touchstart` y no permitir selección mientras se juega. Probar en un iPhone real. |
| El tablero de CAÍDA se ve pequeño.                                                                       | Aceptado. El rediseño queda para otro spec.                                                |

## Qué **no** incluye este spec

- Gestos, más de dos botones, juego en horizontal, mando físico o autodisparo.
- Rediseño de los canvas.
- El resto del sitio en celular.

Cada uno, si llega, va en su propio spec.
