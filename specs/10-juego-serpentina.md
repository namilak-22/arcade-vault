# SPEC 10 — Juego: SERPENTINA

> **Status:** Implementado
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 08, SPEC 09
> **Date:** 2026-12-31
> **Objective:** Hacer jugable SERPENTINA, un Snake de teclado en el que la serpiente come frutas y crece, con su leaderboard.

**Estados válidos:** `Borrador`, `En revisión`, `Aprobado`, `Implementado`, `Obsoleto`.

---

## Contexto

- Reglas de integración: `.agents/skills/nuevo-juego/contrato.md`. Es parte de este spec.
- Origen: juego nuevo, sin código de referencia. Este spec es la única definición de sus reglas.
- Assets: `references/source-assets/snake-assets/` (`fruits.png` y `sprites.js`).
- Fila del catálogo: `serpentina`, existente e inactiva. Conserva su título, su categoría, su color y su portada (`.cover-snake`). Cambia su texto `long`.
- Antes de escribir código hay que leer las guías que pide `AGENTS.md`.

## Scope

**In:**

- Motor en `lib/engines/snake.ts` (`createSnake`) y su clave `serpentina` en `ENGINES`.
- Coordenadas de las frutas en `lib/engines/snake-sprites.ts`, con los nombres corregidos.
- `fruits.png` en `public/assets/serpentina/`.
- Migración que activa la fila `serpentina` y corrige su texto `long`.
- Puntuaciones y rankings con lo que ya existe.
- Controles, crédito de los sprites y migración en `README.md`.

**Fuera de alcance (para futuros specs):**

- Controles táctiles, ratón y mando.
- Protección contra trampas.
- Sonido.
- Skins y botón `SKIN`.
- Frutas especiales con tiempo, puntos distintos por fruta, obstáculos y mapas.
- Paredes que se atraviesan.

## Data model

No hay tablas, columnas ni tipos nuevos. Las puntuaciones usan `saveScore` con `gameId: "serpentina"`.

```ts
// lib/engines/registry.ts
serpentina: { create: createSnake, width: 800, height: 600 }, // sin vidas
```

```sql
update public.games
set
  active = true,
  long = 'Una serpiente de luz recorre la grilla buscando fruta. Cada bocado la alarga, y cada cinco bocados gana velocidad. Si choca con la pared o consigo misma, se acabó.'
where id = 'serpentina';
```

## Sprites

`sprites.js` tiene las coordenadas correctas, pero los nombres no corresponden a los dibujos (su `banana` es una manzana). `snake-sprites.ts` usa las mismas coordenadas, todas con `y: 136` y `h: 160`, y los nombres de esta tabla. El módulo no usa APIs del navegador.

| `x`  | `w` | Dibujo       | Nombre en `sprites.js` |
| ---- | --- | ------------ | ---------------------- |
| 34   | 110 | `apple`      | `banana`               |
| 186  | 150 | `banana`     | `orange`               |
| 378  | 110 | `pineapple`  | `grape`                |
| 540  | 130 | `grapes`     | `garlic`               |
| 712  | 130 | `pumpkin`    | `eggplant`             |
| 894  | 110 | `turnip`     | `strawberry`           |
| 1066 | 110 | `eggplant`   | `cherry`               |
| 1228 | 130 | `strawberry` | `carrot`               |
| 1400 | 130 | `cherry`     | `mushroom`             |
| 1582 | 110 | `carrot`     | `broccoli`             |
| 1734 | 150 | `mushroom`   | `watermelon`           |
| 1906 | 150 | `broccoli`   | `pepper`               |
| 2068 | 170 | `watermelon` | `kiwi`                 |
| 2250 | 140 | `pepper`     | `lemon`                |
| 2432 | 130 | `kiwi`       | `peach`                |
| 2604 | 130 | `lemon`      | `peanut`               |
| 2786 | 110 | `orange`     | `apple`                |
| 2948 | 130 | `peach`      | `tomato`               |
| 3110 | 150 | `peanut`     | `berries`              |
| 3302 | 110 | `raspberry`  | `grapes2`              |
| 3454 | 150 | `tomato`     | `pineapple`            |
| 3637 | 130 | `bowl`       | `melon`                |

- Cada fruta se dibuja a escala 0,2 (como máximo 34×32), centrada en su casilla y con `imageSmoothingEnabled = false`.
- Solo se usa la fila central de la hoja. La imagen se copia sin recortar.

## Reglas del juego

- **Objetivo:** comer frutas y crecer sin chocar.
- **Tablero:** 20 columnas × 15 filas, con casillas de 40 px. Los bordes del canvas son las paredes.
- **Inicio:** la serpiente mide 3 casillas, horizontal, en la fila 7 (empezando en 0), con la cabeza en la columna 9 y la cola en la 7, mirando a la derecha. Hay una fruta en el tablero.
- **Arranque:** espera quieta la primera dirección válida: arriba, abajo o derecha. Izquierda se ignora.
- **Movimiento:** avanza una casilla por paso, en la última dirección elegida.
- **Giros:** no se puede invertir la dirección. Se guardan hasta 2 giros pendientes, uno por paso. Cada giro se valida contra el último guardado, o contra la dirección actual si no hay ninguno. Se descartan los giros repetidos, los contrarios y los que no caben.
- **Frutas:** hay una a la vez. El dibujo se elige al azar entre los 22, con la misma probabilidad (puede repetirse). La casilla se elige al azar entre las libres.
- **Comer:** al entrar la cabeza en la casilla de la fruta, la serpiente crece 1 casilla en ese mismo paso y aparece otra fruta.
- **Puntuación:** 10 por fruta, sea cual sea.
- **Niveles:** `1 + floor(frutas / 5)`. El número sigue subiendo durante toda la partida.
- **Velocidad:** `min(7 + nivel - 1, 16)` casillas por segundo. El tope se alcanza en el nivel 10.
- **Vidas:** no tiene. El motor no informa `lives`.
- **Derrota:** la cabeza sale del tablero o entra en una casilla del cuerpo. Entrar en la casilla que la cola deja libre en ese paso es válido. El modal se abre al momento.
- **Victoria:** la serpiente ocupa las 300 casillas. La última fruta suma sus puntos, se avisa con `onStats` y después con `onGameOver`.
- **Puntuación máxima:** 2970 (297 frutas).
- `restart()` vuelve al estado de inicio, con 0 puntos, nivel 1 y esperando la primera dirección.

### Carga de la imagen

- El motor carga la hoja dentro de `createSnake` y avisa con `onStats` sin esperarla.
- Hasta que carga no se dibuja la fruta y la serpiente no arranca. Las teclas de dirección pulsadas antes se ignoran, no se guardan.
- `destroy()` a mitad de la carga no deja nada en marcha.
- Si falla, se registra el error en la consola.

## Controles

| Tecla o gesto | Acción                                  |
| ------------- | --------------------------------------- |
| `↑` o `W`     | Ir hacia arriba                         |
| `↓` o `S`     | Ir hacia abajo                          |
| `←` o `A`     | Ir a la izquierda                       |
| `→` o `D`     | Ir a la derecha                         |
| `P`           | Pausar y reanudar (es de la plataforma) |

- Solo teclado. No hay controles de ratón.
- Sin pausa y sin terminar la partida, esas ocho teclas se capturan con `preventDefault`. Con `Cmd`, `Ctrl` o `Alt` no se capturan.
- Las repeticiones de una tecla mantenida no hacen nada.
- `Espacio` no se usa.
- `pause()` olvida los giros pendientes y el tiempo acumulado del paso.

## Pantalla

- Canvas de 800×600, ocupado por completo por el tablero.
- Aspecto neón, con los colores del tema:
  - Fondo `#0a0a0f`.
  - Rejilla: líneas de 1 px en `rgba(0, 255, 136, 0.08)`.
  - Pared: borde de 2 px en `#00ff88`.
  - Cuerpo `#00ff88` con resplandor del mismo color.
  - Cabeza `#b6ffda`, con dos ojos `#0a0a0f` en el lado hacia el que avanza.
- Antes de arrancar se muestra en texto pequeño «Flechas o WASD para empezar», sin tapar la serpiente ni la fruta.
- La barra del reproductor muestra puntuación y nivel, sin vidas.
- `components/game-player.tsx`, `components/keyboard-notice.tsx` y `app/globals.css` no cambian.

## Implementation plan

Cada paso deja la aplicación ejecutable. Hasta la migración el juego responde 404: los pasos anteriores se comprueban con build y lint.

1. ~~Copiar `fruits.png` a `public/assets/serpentina/`.~~
2. ~~Crear `lib/engines/snake-sprites.ts` con los datos de la tabla.~~
3. ~~Crear `lib/engines/snake.ts` con las constantes y el estado.~~
4. ~~Añadir la actualización y las reglas.~~
5. ~~Añadir la carga de la imagen y el dibujo.~~
6. ~~Añadir la entrada, el bucle, `pause`, `resume`, `restart`, `destroy` y los dos avisos.~~
7. ~~Registrar el motor en `ENGINES`.~~
8. ~~Escribir la migración, mostrarla, esperar confirmación y aplicarla. Desde aquí se puede jugar.~~
9. ~~Actualizar `README.md`:~~
   - ~~En «Juegos», añadir SERPENTINA a la lista, sus controles y el crédito «Sprites de frutas: Google Snake, vía The Spriters Resource».~~
   - ~~Corregir «Los tres necesitan teclado» y «En los tres» para cuatro juegos.~~
   - ~~En «Preparar Supabase», añadir la migración nueva. «Catálogo de 8 juegos» no cambia.~~

Para comprobar la victoria se puede reducir el tablero o alargar la serpiente inicial de forma temporal. El cambio se revierte antes de terminar.

## Acceptance criteria

**Build**

- [x] `npm run build` termina sin errores.
- [x] `npx eslint app components lib` termina sin errores.
- [x] La consola no muestra errores ni avisos de hidratación en `/juegos/serpentina/jugar`.

**Juego**

- [x] La partida empieza con puntuación 0, nivel 01 y sin vidas en la barra.
- [x] La serpiente mide 3 casillas, está quieta y se ve la ayuda de inicio.
- [x] `←` y `A` no arrancan la partida. `↑`, `↓`, `→`, `W`, `S` y `D` sí, y la ayuda desaparece.
- [x] La serpiente gira con las flechas y con `WASD`.
- [x] Pulsar la dirección contraria no la invierte.
- [x] Dos giros pulsados muy seguidos se ejecutan en dos pasos consecutivos, sin morderse el cuello.
- [x] Al comer una fruta suma 10, crece 1 casilla y aparece otra en una casilla libre.
- [x] Las frutas cambian de dibujo, sin suavizado dentro del canvas ni restos de la fruta vecina.
- [x] Cada 5 frutas sube el nivel. La velocidad aumenta hasta el nivel 10; después el número sigue subiendo y la velocidad no.
- [x] Chocar con cualquiera de las cuatro paredes abre el modal.
- [x] Chocar con el cuerpo abre el modal.
- [x] Entrar en la casilla que la cola deja libre no termina la partida.
- [x] Al llenar el tablero se abre el modal.

**Plataforma**

- [x] `PAUSA`, `P` y cambiar de pestaña detienen la partida; al reanudar no salta.
- [x] Al terminar se abre el modal con la puntuación de la barra.
- [x] En el nombre del modal se pueden escribir `P`, `W`, `A`, `S`, `D` y espacios.
- [x] `FIN` abre el modal y `JUGAR DE NUEVO` empieza de cero.
- [x] Tras entrar y salir varias veces, cada pulsación actúa una sola vez y la velocidad es la misma.
- [x] Fuera del reproductor, las flechas y `Espacio` desplazan la página.
- [x] Emulando un dispositivo táctil aparece el aviso y no hay canvas.

**Catálogo y leaderboard**

- [x] SERPENTINA aparece en inicio, biblioteca y salón, y su detalle muestra el texto nuevo.
- [x] Guardar crea una fila en `scores` con `game_id = 'serpentina'`.
- [x] El detalle y el salón muestran la fila sin recargar, con `best` y `plays` al día.

**Sin regresiones**

- [x] ROCAS, CAÍDA y BLOQUE BUSTER se juegan y guardan como antes.
- [x] `references/` no tiene cambios.

## Decisions

Elegidas por el usuario:

- **Sí:** activar la fila `serpentina`. **No:** renombrarla a SNAKE ni crear otra.
- **Sí:** morir al tocar la pared, sin vidas. **No:** atravesarla ni 3 vidas.
- **Sí:** los 22 dibujos, 10 puntos cada uno. **No:** puntos distintos ni solo frutas.
- **Sí:** un nivel cada 5 frutas. **No:** acelerar en cada bocado ni velocidad fija.
- **Sí:** aspecto neón. **No:** estilo Google Snake ni dos skins.
- **Sí:** rejilla de 20×15. **No:** 32×24.
- **Sí:** sin sonido. **No:** pitidos generados.
- **Sí:** flechas y `WASD`, esperando la primera dirección. **No:** arranque automático.

Propuestas en este borrador:

- **Sí:** 3 casillas al empezar, 7 casillas por segundo y tope de 16.
- **Sí:** hasta 2 giros pendientes, para que los giros rápidos respondan. **No:** solo la última tecla.
- **Sí:** permitir entrar donde estaba la cola. **No:** contarlo como choque.
- **Sí:** victoria al llenar el tablero.
- **Sí:** modal inmediato al morir. **No:** animación de choque.
- **Sí:** dejar el aviso táctil, aunque dibuja también la barra espaciadora. **No:** un aviso propio.

## Riesgos

| Riesgo                                                                                           | Mitigación                                                                         |
| ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Los sprites proceden de Google Snake. Son obra ajena y publicarlos puede acabar en una retirada. | Crédito en `README.md`. Todos están en un archivo, fácil de sustituir por propios. |
| La imagen no carga y la partida no puede empezar.                                                | Se registra el error en la consola. `SALIR` sigue funcionando.                     |
| Quien llene el tablero empata en 2970.                                                           | Aceptado: es muy difícil de alcanzar.                                              |

## Qué **no** incluye este spec

- Otros juegos.
- Controles táctiles, sonido, skins, frutas especiales y obstáculos.

Cada uno, si llega, va en su propio spec.
