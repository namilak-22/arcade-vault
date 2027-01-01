# SPEC JAM-01 — Juego: MAREA INVASORA (clasico)

> **Status:** Borrador
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 08
> **Date:** 2027-01-01
> **Objective:** Hacer jugable MAREA INVASORA, un cañón con escudos contra una formación de criaturas que baja, con su leaderboard.

**Estados válidos:** `Borrador`, `En revisión`, `Aprobado`, `Implementado`, `Obsoleto`.

---

## Contexto

- Tema de la game jam: el juego INVASORES, marcado `me gusta` en `references/sugerencia_juegos.md` (cañón contra una formación que baja, con escudos; enemigos y nave nodriza; 3 vidas o formación abajo).
- Carpeta: `specs/game-jam/invasores/`. La otra variante es `02-juego-invasores-absorcion.md`. Las dos comparten el id `invasores`: solo se implementa una y la otra pasa a `Obsoleto`.
- Reglas de integración: `.agents/skills/nuevo-juego/contrato.md`. Es parte de este spec.
- Origen: juego nuevo, sin código ni assets de referencia. Este spec es la única definición de sus reglas.
- Fila del catálogo: `invasores`, existente e inactiva. Conserva su id, categoría (`SHOOTER`), color (`green`), orden y portada (`.cover-invaders`). Cambian `title`, `short` y `long`.
- Antes de escribir código hay que leer las guías que pide `AGENTS.md`.

## Scope

**In:**

- Motor en `lib/engines/invaders.ts` (`createInvaders`) y su clave `invasores` en `ENGINES`.
- Arte dibujado por código y sonido sintetizado con Web Audio, sin archivos.
- Migración que activa la fila `invasores` y cambia su título y sus textos.
- Puntuaciones y rankings con lo que ya existe.
- Controles y migración en `README.md`, y ficha en `references/juegos.md` y `references/sugerencia_juegos.md`.

**Fuera de alcance (para futuros specs):**

- Controles táctiles, ratón y mando.
- Protección contra trampas.
- Control de volumen o silencio, y música.
- Skins y botón `SKIN`.
- Power-ups, vidas extra y jefes.

## Data model

No hay tablas, columnas ni tipos nuevos. Las puntuaciones usan `saveScore` con `gameId: "invasores"`.

```ts
// lib/engines/registry.ts
invasores: { create: createInvaders, width: 800, height: 600, lives: 3 },
```

```sql
update public.games
set
  active = true,
  title = 'MAREA INVASORA',
  short = 'Frena la marea antes de que toque tierra.',
  long = 'Una marea de criaturas de neón baja en formación, oleada tras oleada. Mueve tu cañón, cúbrete tras los escudos y derriba pronto la nave nodriza, que su premio se esfuma mientras cruza.'
where id = 'invasores';
```

## Reglas del juego

Las posiciones son píxeles del canvas de 800×600, con el origen arriba a la izquierda. Los rectángulos se dan por su esquina superior izquierda.

- **Objetivo:** sumar la máxima puntuación destruyendo oleadas antes de perder las 3 vidas o de que la formación llegue abajo.
- **Niveles:** cada oleada es un nivel. No hay límite.
- **Vidas:** 3 al empezar. No se ganan más.
- **Fin de partida:** solo derrota. No hay victoria.

### Cañón y disparos propios

- Mide 44×24, con el borde superior en `y = 540`. Empieza con el centro en `x = 400`.
- Se mueve a 320 px/s. El centro queda entre `x = 30` y `x = 770`.
- Con las dos direcciones pulsadas a la vez no se mueve.
- Cada disparo mide 4×14, nace centrado sobre el cañón con el borde inferior en `y = 540` y sube a 600 px/s.
- Se dispara al pulsar `Espacio` o al mantenerlo, con un mínimo de 0,35 s entre disparos y como máximo 2 disparos propios en pantalla.
- Un disparo desaparece al salir por arriba o al tocar un enemigo, la nave nodriza, un escudo o un disparo enemigo.

### Formación

- Rejilla de 9 columnas × 5 filas. Cada enemigo mide 33×24. La columna `c` (0 a 8) tiene su borde izquierdo en `x = 160 + 56c` y la fila `f` (0 a 4) su borde superior en `y = 96 + 40f + d`.
- `d = 18 × min(oleada − 1, 5)`: las oleadas empiezan más abajo, hasta la sexta.
- Avanza a saltos de 10 px, empezando hacia la derecha. Si el siguiente salto dejara algún enemigo vivo fuera de `x = 20` a `x = 780`, en su lugar baja 16 px y cambia de sentido.
- Segundos entre saltos: `(0,05 + 0,55 × (n − 1) / 44) × max(0,6; 1 − 0,05 × (oleada − 1))`, donde `n` es el número de enemigos vivos.
- El motor acumula el tiempo y da en cada fotograma todos los saltos que quepan, aplicando la regla del margen en cada uno. El sobrante pasa al siguiente.

### Enemigos

| Especie | Letra | Golpes | Puntos | Color     |
| ------- | ----- | ------ | ------ | --------- |
| Polilla | `p`   | 1      | 15     | `#ff2e88` |
| Ojo     | `o`   | 1      | 25     | `#00f0ff` |
| Coraza  | `c`   | 2      | 40     | `#ffd400` |

La coraza no puntúa con el primer golpe. Desde entonces se dibuja con opacidad 0,5.

### Oleadas

Seis formaciones, de la fila 0 a la 4 (`.` es hueco). La oleada `w` usa la formación `((w − 1) mod 6) + 1`.

| Fila | 1 Muro      | 2 Galones   | 3 Columnas  | 4 Damero    | 5 Rombo     | 6 Fortaleza |
| ---- | ----------- | ----------- | ----------- | ----------- | ----------- | ----------- |
| 0    | `ooooooooo` | `cc.....cc` | `cc.ccc.cc` | `c.c.c.c.c` | `....c....` | `ccccccccc` |
| 1    | `ooooooooo` | `oocc.ccoo` | `oo.ooo.oo` | `.o.o.o.o.` | `..ococo..` | `coooooooc` |
| 2    | `ppppppppp` | `ppoocoopp` | `oo.ooo.oo` | `o.o.o.o.o` | `pooocooop` | `coooooooc` |
| 3    | `ppppppppp` | `..ppopp..` | `pp.ppp.pp` | `.p.p.p.p.` | `..popop..` | `cpppppppc` |
| 4    | `.........` | `....p....` | `pp.ppp.pp` | `p.p.p.p.p` | `....p....` | `ppppppppp` |

### Disparos enemigos

- El primer disparo de cada oleada sale a los 1,5 s de empezar a moverse. Después, cada `base × r` segundos, con `base = max(0,45; 1,3 − 0,1 × (oleada − 1))` y `r` al azar entre 0,7 y 1,3.
- Dispara el enemigo vivo más bajo de una columna elegida al azar entre las que tienen enemigos.
- Máximo en pantalla: `min(3 + floor((oleada − 1) / 2), 6)`. Si está lleno, el disparo sale en cuanto queda un hueco.
- Miden 6×14, nacen centrados bajo el enemigo y bajan a `min(220 + 20 × (oleada − 1), 340)` px/s.
- Desaparecen al salir por abajo o al tocar un escudo, el cañón vulnerable o un disparo propio. Durante la invulnerabilidad atraviesan el cañón.
- Un choque entre disparos los elimina a los dos y no puntúa.

Los disparos propios y enemigos avanzan en subpasos de 4 px como máximo, comprobando choques en cada uno.

### Escudos

- Tres escudos de 14×6 celdas de 6 px (84×36), con el borde superior en `y = 474` y el izquierdo en `x = 158`, `358` y `558`.
- Forma de cada uno:

```
..##########..
.############.
##############
##############
.############.
..##########..
```

- Un disparo, propio o enemigo, que toca una celda destruye esa celda y las contiguas a su izquierda y derecha, si existen.
- Si toca varias celdas a la vez, cuenta la de la primera fila en su sentido de avance (la más baja para el propio, la más alta para el enemigo) y, dentro de ella, la de centro más cercano al centro del disparo; en empate, la de la izquierda.
- Un enemigo que pisa celdas las destruye.
- Los tres se restauran al empezar cada oleada.

### Nave nodriza

- Mide 64×28, con el borde superior en `y = 52`.
- Aparece tras un tiempo de juego al azar entre 18 y 28 s. El contador vuelve a empezar, con otro valor, cada vez que la nave desaparece y en cada oleada.
- Entra por la izquierda (`x = −64`) o por la derecha (`x = 800`), al azar, y cruza a 140 px/s. No dispara.
- Su premio baja mientras cruza: `max(50; 250 − 50 × floor(recorrido / 160))`, con el recorrido en píxeles. El valor actual se dibuja sobre ella.
- Un disparo la destruye, suma ese premio y lo muestra 0,8 s donde estaba.

### Puntuación

- Los puntos de la tabla de enemigos y el premio de la nave nodriza.
- Al destruir la última criatura de la oleada, `100 × oleada`.
- La puntuación se limita a 9999999. Al llegar, se queda ahí y la partida sigue.

### Flujo

- **Inicio de oleada:** 2 s con el texto «OLEADA N». El cañón se mueve, no se dispara (las pulsaciones no se guardan), la formación está quieta y no corre el contador de la nave nodriza. La partida empieza así.
- **Oleada completada:** al morir el último enemigo se suma el bono, se eliminan todos los disparos y la nave nodriza (sin puntos), sube el nivel y empieza la oleada siguiente. El cañón conserva su posición.
- **Vida perdida:** un disparo enemigo toca el rectángulo de 44×24 del cañón. Se eliminan todos los disparos y todo se detiene 1,5 s, salvo las partículas de la explosión. Después el cañón reaparece en `x = 400`, invulnerable 2 s y parpadeando. La formación, los escudos y la nave nodriza siguen como estaban.
- **Derrota:** al perder la última vida, o cuando el borde inferior de un enemigo vivo llega a `y ≥ 532`, aunque queden vidas. En los dos casos las vidas quedan en 0, se avisa con `onStats`, después con `onGameOver` y el modal se abre al momento.
- **Orden en cada fotograma:** entrada y cañón, formación y nave nodriza, disparos propios, fin de oleada, disparos enemigos y línea de derrota. Si el último enemigo muere en el mismo fotograma en que iba a impactar un disparo enemigo, la oleada se completa y no se pierde la vida.
- El tiempo por fotograma se limita a 0,05 s.
- `restart()` vuelve a la oleada 1, con 0 puntos, 3 vidas y los escudos enteros.

### Sonido

Se genera con Web Audio, sin archivos. La frecuencia va en línea recta del primer valor al segundo y el volumen cae hasta 0,001.

| Suceso                | Onda       | Frecuencia (Hz)             | Duración           | Volumen |
| --------------------- | ---------- | --------------------------- | ------------------ | ------- |
| Disparo propio        | `square`   | 880 a 220                   | 0,08 s             | 0,08    |
| Enemigo destruido     | `triangle` | 320 a 80                    | 0,12 s             | 0,15    |
| Primer golpe a coraza | `square`   | 160                         | 0,05 s             | 0,10    |
| Cañón destruido       | `sawtooth` | 200 a 40                    | 0,60 s             | 0,20    |
| Nave nodriza en vuelo | `sine`     | 660 y 880, alternas         | 0,08 s cada 0,25 s | 0,06    |
| Nave nodriza abatida  | `triangle` | 523 a 1046                  | 0,25 s             | 0,18    |
| Oleada completada     | `triangle` | 392, 523, 659 y 784 en fila | 0,09 s cada nota   | 0,15    |

- El `AudioContext` se crea dentro de `createInvaders`, en la primera pulsación de una tecla del juego.
- `pause()` lo suspende, `resume()` lo reanuda y `destroy()` lo cierra. `restart()` detiene los sonidos pendientes y lo reanuda.
- Si Web Audio falla o el navegador lo bloquea, la partida sigue sin sonido.

## Controles

| Tecla o gesto | Acción                                  |
| ------------- | --------------------------------------- |
| `←` o `A`     | Mover el cañón a la izquierda           |
| `→` o `D`     | Mover el cañón a la derecha             |
| `Espacio`     | Disparar (se puede mantener)            |
| `P`           | Pausar y reanudar (es de la plataforma) |

- Solo teclado.
- Sin pausa y sin terminar la partida, `←`, `→`, `A`, `D` y `Espacio` se capturan con `preventDefault`. Con `Cmd`, `Ctrl` o `Alt` no se capturan.
- Una pulsación de `Espacio` más corta que un fotograma también dispara, si el disparo es posible.
- `pause()` y la pérdida de foco de la ventana (`blur`) olvidan las teclas mantenidas.

## Pantalla

- Canvas de 800×600.
- Fondo `#0a0a0f`, con 60 estrellas fijas de 1 o 2 px en blanco con opacidad entre 0,25 y 0,6, colocadas al azar al crear el motor.
- Suelo: línea de 2 px en `#00ff88` en `y = 576`.
- Cañón y escudos en `#00ff88`. Disparos propios en blanco. Disparos enemigos en `#ff2e88`, en zigzag. Nave nodriza en `#ff5533`.
- Enemigos, cañón y nave nodriza se dibujan con estas matrices (`#` es un píxel). Los enemigos usan píxeles de 3 px; el cañón y la nave, de 4 px.

| Polilla       | Ojo           | Coraza        |
| ------------- | ------------- | ------------- |
| `##.......##` | `....###....` | `...#####...` |
| `###..#..###` | `..#######..` | `.#########.` |
| `####.#.####` | `.###...###.` | `##.##.##.##` |
| `###########` | `###..#..###` | `###########` |
| `.####.####.` | `.###...###.` | `##.......##` |
| `..###.###..` | `..#######..` | `###########` |

Cada enemigo añade dos filas que alternan entre A y B en cada salto de la formación.

| Fotograma | Polilla                       | Ojo                           | Coraza                        |
| --------- | ----------------------------- | ----------------------------- | ----------------------------- |
| A         | `..##...##..` / `.##.....##.` | `.#..#.#..#.` / `#...#.#...#` | `.##.....##.` / `##.......##` |
| B         | `...##.##...` / `..##...##..` | `..#.#.#.#..` / `.#..#.#..#.` | `..##...##..` / `.##.....##.` |

Cañón (11×6):

```
.....#.....
.....#.....
#...###...#
##.#####.##
###########
.##.....##.
```

Nave nodriza (16×7):

```
......####......
....##....##....
...#..####..#...
..############..
###.##.##.##.###
..############..
....#......#....
```

- Cada enemigo destruido suelta 8 partículas de su color durante 0,4 s; el cañón, 20 durante 1 s.
- «OLEADA N» se dibuja centrado en `y = 430`, en `monospace` de 24 px. En la oleada 1, debajo, en 13 px: «← → mover · ESPACIO disparar».
- La barra del reproductor muestra puntuación, vidas y nivel.
- `components/game-player.tsx`, `components/keyboard-notice.tsx` y `app/globals.css` no cambian.

## Implementation plan

Cada paso deja la aplicación ejecutable. Hasta la migración el juego responde 404: los pasos anteriores se comprueban con build y lint.

1. Crear `lib/engines/invaders.ts` con las constantes, las matrices, las formaciones y el estado.
2. Añadir la formación, el cañón, los disparos, los escudos, la nave nodriza y el flujo.
3. Añadir el dibujo.
4. Añadir la entrada, el bucle, el sonido, `pause`, `resume`, `restart`, `destroy` y los dos avisos.
5. Registrar el motor en `ENGINES`.
6. Escribir la migración, mostrarla, esperar confirmación y aplicarla. Desde aquí se puede jugar.
7. Actualizar `README.md` (juegos, controles, frases que cuentan cuántos juegos hay y migración nueva; «Catálogo de 8 juegos» no cambia), `references/juegos.md` (mover la fila a «Implementados» con el título MAREA INVASORA y el enlace `../specs/game-jam/invasores/01-juego-invasores-clasico.md`) y `references/sugerencia_juegos.md` (pasar `invasores` a `implementado`).

Para comprobar las oleadas altas, la derrota por formación o el límite de puntos se pueden cambiar los valores iniciales de forma temporal. El cambio se revierte antes de terminar.

## Acceptance criteria

**Build**

- [ ] `npm run build` termina sin errores.
- [ ] `npx eslint app components lib` termina sin errores.
- [ ] La consola no muestra errores ni avisos de hidratación en `/juegos/invasores/jugar`.

**Juego**

- [ ] La partida empieza con puntuación 0, 3 vidas y nivel 01, con «OLEADA 1», la ayuda y tres escudos enteros.
- [ ] Durante los 2 s de inicio de oleada el cañón se mueve, no dispara y la formación está quieta.
- [ ] El cañón se mueve con `←`, `→`, `A` y `D` a velocidad constante y no sale de `x = 30` a `x = 770`.
- [ ] Con las dos direcciones pulsadas a la vez, el cañón no se mueve.
- [ ] Mantener `Espacio` dispara cada 0,35 s como mínimo y nunca hay más de 2 disparos propios.
- [ ] La formación avanza a saltos, baja 16 px y cambia de sentido en los márgenes, y se acelera al quedar menos enemigos.
- [ ] Polilla, ojo y coraza suman 15, 25 y 40. La coraza aguanta dos golpes y solo puntúa en el segundo.
- [ ] Las oleadas 1 a 6 muestran las formaciones de la tabla y la 7 repite la primera, más baja y más rápida que la 1.
- [ ] Solo dispara el enemigo más bajo de cada columna y en la oleada 1 nunca hay más de 3 disparos enemigos.
- [ ] Un disparo propio y uno enemigo que chocan desaparecen sin sumar.
- [ ] Un disparo que toca un escudo destruye la celda alcanzada y sus vecinas de la izquierda y la derecha.
- [ ] El paso de enemigos borra las celdas que pisan, y los escudos se restauran en la oleada siguiente.
- [ ] La nave nodriza aparece entre 18 y 28 s de juego, cruza de lado a lado y el número sobre ella baja de 250 a 50.
- [ ] Al abatirla suma el número que mostraba.
- [ ] Completar la oleada `N` suma `100 × N`, sube el nivel y elimina los disparos.
- [ ] Una nave nodriza en pantalla al completar la oleada desaparece sin sumar.
- [ ] Un impacto quita 1 vida, detiene la acción 1,5 s y el cañón reaparece en el centro con 2 s de invulnerabilidad.
- [ ] Durante la invulnerabilidad los disparos enemigos atraviesan el cañón.
- [ ] Perder la tercera vida abre el modal.
- [ ] Si la formación llega a `y = 532` se abre el modal aunque queden vidas, y la barra no muestra corazones.
- [ ] La puntuación no pasa de 9999999.
- [ ] Suenan los siete sucesos de la tabla de sonido.

**Plataforma**

- [ ] `PAUSA`, `P` y cambiar de pestaña detienen la partida y el sonido; al reanudar no salta.
- [ ] Al terminar se abre el modal con la puntuación de la barra.
- [ ] En el nombre del modal se pueden escribir `P`, `A`, `D` y espacios.
- [ ] `FIN` abre el modal y `JUGAR DE NUEVO` empieza de cero, con sonido.
- [ ] Tras entrar y salir varias veces, cada pulsación actúa una sola vez y cada sonido suena una sola vez.
- [ ] Fuera del reproductor, las flechas y `Espacio` desplazan la página.
- [ ] Emulando un dispositivo táctil aparece el aviso y no hay canvas.

**Catálogo y leaderboard**

- [ ] MAREA INVASORA aparece en inicio, biblioteca y salón, con su texto nuevo y la portada `.cover-invaders`.
- [ ] Guardar crea una fila en `scores` con `game_id = 'invasores'`.
- [ ] El detalle y el salón muestran la fila sin recargar, con `best` y `plays` al día.

**Sin regresiones**

- [ ] ROCAS, CAÍDA, BLOQUE BUSTER y SERPENTINA se juegan y guardan como antes.
- [ ] En `references/` solo cambian `juegos.md` y `sugerencia_juegos.md`.

## Decisions

Decididas por el agente:

- **Sí:** título MAREA INVASORA, porque se pidió un nombre propio y conserva la idea de invasión. **No:** mantener INVASORES, ni ENJAMBRE, que es un juego rechazado.
- **Sí:** activar la fila `invasores` con su id, color y portada, porque ya describe este género y la portada es genérica. **No:** crear otra fila ni rehacer la portada.
- **Sí:** criaturas propias (polilla, ojo y coraza) con matrices definidas aquí, porque se pidió arte original. **No:** siluetas parecidas a las de juegos comerciales ni sprites externos.
- **Sí:** 9 columnas, 3 escudos hexagonales y puntos de 15, 25 y 40, para tener trazado y cifras propios. **No:** la rejilla, los búnkeres y la tabla de puntos de los clásicos.
- **Sí:** seis formaciones distintas y corazas de dos golpes, para que cada oleada cambie. **No:** la misma rejilla repetida.
- **Sí:** premio de la nodriza que baja al cruzar, porque premia reaccionar pronto. **No:** premio al azar.
- **Sí:** 2 disparos con 0,35 s de espera y autofuego al mantener, porque permite corregir un fallo sin llenar la pantalla. **No:** un solo disparo en pantalla.
- **Sí:** oleadas sin fin, para que el ranking no tenga techo práctico. **No:** victoria tras un número fijo.
- **Sí:** sonido sintetizado y propio, porque se pidió sonido original. **No:** sin sonido, ni archivos de audio, ni el latido de marcha de los clásicos.
- **Sí:** solo teclado, porque el cañón solo se mueve en horizontal y las teclas bastan. **No:** ratón.
- **Sí:** escudos restaurados en cada oleada, para no dejar las oleadas altas sin cobertura. **No:** que conserven el daño.

## Riesgos

| Riesgo                                                            | Mitigación                                                                     |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Se percibe como copia de un clásico comercial.                    | Nombre, criaturas, formaciones, escudos y sonidos propios.                     |
| Las cifras de dificultad no están probadas en un prototipo.       | Están en constantes al principio del motor, fáciles de ajustar.                |
| Desde la oleada 10 la dificultad deja de subir y alarga partidas. | Aceptado: los topes mantienen el juego jugable. Se pueden subir tras probarlo. |
| La pausa al abrir el modal corta el sonido de la última vida.     | Aceptado.                                                                      |
| El navegador bloquea el audio antes de una interacción.           | El contexto se crea con la primera tecla.                                      |

## Qué **no** incluye este spec

- Otros juegos.
- Controles táctiles, ratón, silencio, skins, power-ups y jefes.

Cada uno, si llega, va en su propio spec.
