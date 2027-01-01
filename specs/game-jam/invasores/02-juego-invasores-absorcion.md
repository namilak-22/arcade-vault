# SPEC JAM-02 — Juego: MAREA INVASORA (absorcion)

> **Status:** Borrador
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 08
> **Date:** 2027-01-01
> **Objective:** Hacer jugable MAREA INVASORA, un cañón sin escudos que absorbe disparos y los devuelve en un rayo contra una formación que baja, con su leaderboard.

**Estados válidos:** `Borrador`, `En revisión`, `Aprobado`, `Implementado`, `Obsoleto`.

---

## Contexto

- Tema de la game jam: el juego INVASORES, marcado `me gusta` en `references/sugerencia_juegos.md` (cañón contra una formación que baja; enemigos y nave nodriza; 3 vidas o formación abajo). Esta variante cambia los escudos fijos por un campo que el jugador activa.
- Carpeta: `specs/game-jam/invasores/`. La otra variante es `01-juego-invasores-clasico.md`. Las dos comparten el id `invasores`: solo se implementa una y la otra pasa a `Obsoleto`.
- Reglas de integración: `.agents/skills/nuevo-juego/contrato.md`. Es parte de este spec.
- Origen: juego nuevo, sin código ni assets de referencia. Este spec es la única definición de sus reglas.
- Fila del catálogo: `invasores`, existente e inactiva. Conserva su id, categoría (`SHOOTER`), color (`green`), orden y portada (`.cover-invaders`). Cambian `title`, `short` y `long`.
- Antes de escribir código hay que leer las guías que pide `AGENTS.md`.

## Scope

**In:**

- Motor en `lib/engines/invaders.ts` (`createInvaders`) y su clave `invasores` en `ENGINES`.
- Campo de absorción, carga y rayo.
- Campaña de 8 oleadas con victoria.
- Arte dibujado por código y sonido sintetizado con Web Audio, sin archivos.
- Migración que activa la fila `invasores` y cambia su título y sus textos.
- Puntuaciones y rankings con lo que ya existe.
- Controles y migración en `README.md`, y ficha en `references/juegos.md` y `references/sugerencia_juegos.md`.

**Fuera de alcance (para futuros specs):**

- Controles táctiles, ratón y mando.
- Protección contra trampas.
- Control de volumen o silencio, y música.
- Skins y botón `SKIN`.
- Power-ups, vidas extra, jefes y modo sin fin.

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
  short = 'Absorbe sus disparos y devuélvelos.',
  long = 'Una marea de criaturas de neón baja en formación y tu cañón no tiene escudos. Absorbe sus disparos, carga energía y suéltala en un rayo que multiplica los puntos. Resiste ocho oleadas.'
where id = 'invasores';
```

## Reglas del juego

Las posiciones son píxeles del canvas de 800×600, con el origen arriba a la izquierda. Los rectángulos se dan por su esquina superior izquierda.

- **Objetivo:** superar 8 oleadas con la máxima puntuación, arriesgando para cargar el rayo.
- **Niveles:** 8, uno por oleada, sin bucle.
- **Vidas:** 3 al empezar. No se ganan más.
- **Fin de partida:** derrota o victoria.

### Cañón y disparos propios

- Mide 44×24, con el borde superior en `y = 540`. Empieza con el centro en `x = 400`.
- Se mueve a 320 px/s. El centro queda entre `x = 30` y `x = 770`.
- Con las dos direcciones pulsadas a la vez no se mueve.
- Cada disparo mide 4×14, nace centrado sobre el cañón con el borde inferior en `y = 540` y sube a 600 px/s.
- Se dispara al pulsar `Espacio` o al mantenerlo, con un mínimo de 0,4 s entre disparos y como máximo 2 disparos propios en pantalla.
- Un disparo desaparece al salir por arriba o al tocar un enemigo, la nave nodriza o un disparo enemigo.

### Campo de absorción

- Se enciende al pulsar `↓` o `S` y sigue activo mientras se mantiene. Ocupa un rectángulo de 76×20 centrado sobre el cañón, de `y = 516` a `y = 536`.
- Mientras está activo, el cañón no se mueve, no dispara y no puede lanzar el rayo.
- **Energía:** capacidad de 0,8 s. Se gasta 1 s por segundo activo y se recupera 0,5 s por segundo inactivo.
- Para encenderlo hacen falta al menos 0,2 s de energía. Si llega a 0, se apaga y queda bloqueado hasta recuperar los 0,8 s.
- Una pulsación que no puede encenderlo no hace nada: el cañón se mueve y dispara con normalidad aunque la tecla siga pulsada, y el campo no se enciende hasta una pulsación nueva.
- Cada disparo enemigo que toca el campo desaparece, suma 5 puntos y da 1 punto de carga, hasta un máximo de 5. Con la carga llena, sigue desapareciendo y sumando 5.

### Rayo

- Se lanza al pulsar `↑` o `W` con al menos 1 punto de carga y el campo apagado. Mantener la tecla no lo repite.
- Gasta toda la carga `k`. Es una columna de `8 + 12k` px de ancho (20, 32, 44, 56 o 68), centrada en el cañón, de `y = 0` a `y = 540`.
- Actúa al instante: destruye los enemigos que toca (las corazas, de un golpe), la nave nodriza y los disparos enemigos.
- Los puntos de los enemigos y de la nave nodriza destruidos por el rayo se multiplican por `k`. Los disparos que elimina no suman ni dan carga.
- Se ve durante 0,25 s, sin efecto después del instante en que se lanza.

### Formación

- Rejilla de 8 columnas × 4 filas, 32 enemigos. Cada enemigo mide 33×24. La columna `c` (0 a 7) tiene su borde izquierdo en `x = 160 + 64c` y la fila `f` (0 a 3) su borde superior en `y = 100 + 44f + d`.
- `d = 12 × (oleada − 1)`.
- Avanza a saltos de 10 px, empezando hacia la derecha. Si el siguiente salto dejara algún enemigo vivo fuera de `x = 20` a `x = 780`, en su lugar baja 16 px y cambia de sentido.
- Segundos entre saltos: `(0,05 + 0,5 × (n − 1) / 31) × max(0,65; 1 − 0,05 × (oleada − 1))`, donde `n` es el número de enemigos vivos.
- El motor acumula el tiempo y da en cada fotograma todos los saltos que quepan, aplicando la regla del margen en cada uno. El sobrante pasa al siguiente.

### Enemigos

| Especie | Letra | Golpes de disparo | Puntos | Color     |
| ------- | ----- | ----------------- | ------ | --------- |
| Polilla | `p`   | 1                 | 15     | `#ff2e88` |
| Ojo     | `o`   | 1                 | 25     | `#00f0ff` |
| Coraza  | `c`   | 2                 | 40     | `#ffd400` |

La coraza no puntúa con el primer disparo. Desde entonces se dibuja con opacidad 0,5.

### Oleadas

Cada fila tiene sus 8 enemigos de la misma especie.

| Oleada | Fila 0 | Fila 1 | Fila 2 | Fila 3 |
| ------ | ------ | ------ | ------ | ------ |
| 1      | `o`    | `p`    | `p`    | `p`    |
| 2      | `o`    | `o`    | `p`    | `p`    |
| 3      | `c`    | `o`    | `p`    | `p`    |
| 4      | `c`    | `o`    | `o`    | `p`    |
| 5      | `c`    | `c`    | `o`    | `p`    |
| 6      | `c`    | `c`    | `o`    | `o`    |
| 7      | `c`    | `c`    | `c`    | `o`    |
| 8      | `c`    | `c`    | `c`    | `c`    |

### Disparos enemigos

- El primer disparo de cada oleada sale a los 1 s de empezar a moverse. Después, cada `base × r` segundos, con `base = max(0,35; 0,8 − 0,07 × (oleada − 1))` y `r` al azar entre 0,7 y 1,3.
- Dispara el enemigo vivo más bajo de una columna elegida al azar entre las que tienen enemigos.
- Máximo en pantalla: `min(4 + floor(oleada / 2), 8)`. Si está lleno, el disparo sale en cuanto queda un hueco.
- Miden 6×14, nacen centrados bajo el enemigo y bajan a `200 + 15 × (oleada − 1)` px/s.
- Desaparecen al salir por abajo o al tocar el campo, el cañón vulnerable o un disparo propio. Durante la invulnerabilidad atraviesan el cañón, pero el campo los absorbe igual.
- Un choque entre disparos los elimina a los dos y no puntúa.

Los disparos propios y enemigos avanzan en subpasos de 4 px como máximo, comprobando choques en cada uno. El campo se comprueba antes que el cañón.

### Nave nodriza

- Mide 64×28, con el borde superior en `y = 52`.
- Aparece tras un tiempo de juego al azar entre 15 y 22 s. El contador vuelve a empezar, con otro valor, cada vez que la nave desaparece y en cada oleada.
- Entra por la izquierda (`x = −64`) o por la derecha (`x = 800`), al azar, y cruza a 140 px/s. No dispara.
- Su premio baja mientras cruza: `max(50; 250 − 50 × floor(recorrido / 160))`, con el recorrido en píxeles. El valor actual se dibuja sobre ella.
- Un disparo o el rayo la destruyen, suman el premio (por `k` con el rayo) y muestran los puntos 0,8 s donde estaba.

### Puntuación

- Enemigos: los puntos de su tabla, por `k` si los destruye el rayo.
- Nave nodriza: su premio, por `k` si la destruye el rayo.
- Disparo absorbido: 5.
- Al destruir el último enemigo de la oleada, `100 × oleada`.
- Victoria: además, `500 × vidas restantes`.
- La puntuación se limita a 9999999.

### Flujo

- **Inicio de oleada:** 2 s con el texto «OLEADA N». El cañón se mueve, no dispara, no usa el campo ni el rayo (las pulsaciones no se guardan), la formación está quieta y no corre el contador de la nave nodriza. La partida empieza así, con 0 de carga y la energía llena.
- **Oleada completada (1 a 7):** al morir el último enemigo se suma el bono, se eliminan los disparos y la nave nodriza (sin puntos), sube el nivel y empieza la oleada siguiente. El cañón conserva su posición y su carga; la energía se llena.
- **Vida perdida:** un disparo enemigo toca el rectángulo de 44×24 del cañón. La carga vuelve a 0, se eliminan todos los disparos y todo se detiene 1,5 s, salvo las partículas. Después el cañón reaparece en `x = 400`, con la energía llena, invulnerable 2 s y parpadeando. La formación y la nave nodriza siguen como estaban.
- **Derrota:** al perder la última vida, o cuando el borde inferior de un enemigo vivo llega a `y ≥ 512`, aunque queden vidas. Las vidas quedan en 0, se avisa con `onStats`, después con `onGameOver` y el modal se abre al momento.
- **Victoria:** al morir el último enemigo de la oleada 8 se suman los dos bonos, se avisa con `onStats` (nivel 8 y las vidas restantes), después con `onGameOver` y el modal se abre al momento.
- **Orden en cada fotograma:** entrada, campo y cañón, formación y nave nodriza, rayo, disparos propios, fin de oleada, disparos enemigos y línea de derrota. Si el último enemigo muere en el mismo fotograma en que iba a impactar un disparo enemigo, la oleada se completa y no se pierde la vida.
- El tiempo por fotograma se limita a 0,05 s.
- `restart()` vuelve a la oleada 1, con 0 puntos, 3 vidas, 0 de carga y la energía llena.

### Sonido

Se genera con Web Audio, sin archivos. La frecuencia va en línea recta del primer valor al segundo y el volumen cae hasta 0,001.

| Suceso                | Onda       | Frecuencia (Hz)             | Duración           | Volumen |
| --------------------- | ---------- | --------------------------- | ------------------ | ------- |
| Disparo propio        | `square`   | 880 a 220                   | 0,08 s             | 0,08    |
| Enemigo destruido     | `triangle` | 320 a 80                    | 0,12 s             | 0,15    |
| Primer golpe a coraza | `square`   | 160                         | 0,05 s             | 0,10    |
| Disparo absorbido     | `sine`     | 440 a 880                   | 0,10 s             | 0,15    |
| Rayo                  | `sawtooth` | 110 a 880                   | 0,30 s             | 0,20    |
| Cañón destruido       | `sawtooth` | 200 a 40                    | 0,60 s             | 0,20    |
| Nave nodriza en vuelo | `sine`     | 660 y 880, alternas         | 0,08 s cada 0,25 s | 0,06    |
| Nave nodriza abatida  | `triangle` | 523 a 1046                  | 0,25 s             | 0,18    |
| Oleada completada     | `triangle` | 392, 523, 659 y 784 en fila | 0,09 s cada nota   | 0,15    |

- El `AudioContext` se crea dentro de `createInvaders`, en la primera pulsación de una tecla del juego.
- `pause()` lo suspende, `resume()` lo reanuda y `destroy()` lo cierra. `restart()` detiene los sonidos pendientes y lo reanuda.
- Si Web Audio falla o el navegador lo bloquea, la partida sigue sin sonido.

## Controles

| Tecla o gesto | Acción                                    |
| ------------- | ----------------------------------------- |
| `←` o `A`     | Mover el cañón a la izquierda             |
| `→` o `D`     | Mover el cañón a la derecha               |
| `Espacio`     | Disparar (se puede mantener)              |
| `↓` o `S`     | Campo de absorción (mientras se mantiene) |
| `↑` o `W`     | Lanzar el rayo                            |
| `P`           | Pausar y reanudar (es de la plataforma)   |

- Solo teclado.
- Sin pausa y sin terminar la partida, las cuatro flechas, `W`, `A`, `S`, `D` y `Espacio` se capturan con `preventDefault`. Con `Cmd`, `Ctrl` o `Alt` no se capturan.
- Una pulsación de `Espacio`, `↑` o `W` más corta que un fotograma también actúa, si la acción es posible.
- `pause()` y la pérdida de foco de la ventana (`blur`) olvidan las teclas mantenidas.

## Pantalla

- Canvas de 800×600.
- Fondo `#0a0a0f`, con 60 estrellas fijas de 1 o 2 px en blanco con opacidad entre 0,25 y 0,6, colocadas al azar al crear el motor.
- Suelo: línea de 2 px en `#00ff88` en `y = 576`.
- Cañón en `#00ff88`. Disparos propios en blanco. Disparos enemigos en `#ff2e88`, en zigzag. Nave nodriza en `#ff5533`.
- Campo: arco de 3 px en `#00f0ff` dentro de su rectángulo, con relleno al 20 % de opacidad.
- Rayo: columna en `#00f0ff` con un núcleo blanco de la mitad de ancho, que se desvanece en 0,25 s.
- Abajo a la izquierda, bajo el suelo: «CARGA» y 5 casillas de 14×10, tantas encendidas como puntos de carga. Con carga, el cañón brilla en `#00f0ff`.
- Abajo a la derecha, bajo el suelo: «CAMPO» y una barra de 120×8 con la energía, en gris mientras está bloqueado.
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
- «OLEADA N» se dibuja centrado en `y = 430`, en `monospace` de 24 px. En la oleada 1, debajo, en 13 px: «← → mover · ESPACIO disparar · ↓ absorber · ↑ rayo».
- La barra del reproductor muestra puntuación, vidas y nivel.
- `components/game-player.tsx`, `components/keyboard-notice.tsx` y `app/globals.css` no cambian.

## Implementation plan

Cada paso deja la aplicación ejecutable. Hasta la migración el juego responde 404: los pasos anteriores se comprueban con build y lint.

1. Crear `lib/engines/invaders.ts` con las constantes, las matrices, las oleadas y el estado.
2. Añadir la formación, el cañón, los disparos, la nave nodriza y el flujo con derrota y victoria.
3. Añadir el campo de absorción, la carga y el rayo.
4. Añadir el dibujo.
5. Añadir la entrada, el bucle, el sonido, `pause`, `resume`, `restart`, `destroy` y los dos avisos.
6. Registrar el motor en `ENGINES`.
7. Escribir la migración, mostrarla, esperar confirmación y aplicarla. Desde aquí se puede jugar.
8. Actualizar `README.md` (juegos, controles, frases que cuentan cuántos juegos hay y migración nueva; «Catálogo de 8 juegos» no cambia), `references/juegos.md` (mover la fila a «Implementados» con el título MAREA INVASORA y el enlace `../specs/game-jam/invasores/02-juego-invasores-absorcion.md`) y `references/sugerencia_juegos.md` (pasar `invasores` a `implementado`).

Para comprobar las oleadas altas, la victoria, la derrota por formación o el límite de puntos se pueden cambiar los valores iniciales de forma temporal. El cambio se revierte antes de terminar.

## Acceptance criteria

**Build**

- [ ] `npm run build` termina sin errores.
- [ ] `npx eslint app components lib` termina sin errores.
- [ ] La consola no muestra errores ni avisos de hidratación en `/juegos/invasores/jugar`.

**Juego**

- [ ] La partida empieza con puntuación 0, 3 vidas y nivel 01, con «OLEADA 1», la ayuda, la carga a 0, el campo lleno y sin escudos.
- [ ] Durante los 2 s de inicio de oleada el cañón se mueve y no actúan `Espacio`, el campo ni el rayo.
- [ ] El cañón se mueve con `←`, `→`, `A` y `D` y no sale de `x = 30` a `x = 770`.
- [ ] Con las dos direcciones pulsadas a la vez, el cañón no se mueve.
- [ ] Mantener `Espacio` dispara cada 0,4 s como mínimo y nunca hay más de 2 disparos propios.
- [ ] La formación avanza a saltos, baja 16 px y cambia de sentido en los márgenes, y se acelera al quedar menos enemigos.
- [ ] Polilla, ojo y coraza suman 15, 25 y 40 con disparos. La coraza aguanta dos y solo puntúa en el segundo.
- [ ] Las 8 oleadas tienen las filas de la tabla.
- [ ] Solo dispara el enemigo más bajo de cada columna y en la oleada 1 nunca hay más de 4 disparos enemigos.
- [ ] Un disparo propio y uno enemigo que chocan desaparecen sin sumar.
- [ ] `↓` y `S` encienden el campo, y mientras está activo el cañón no se mueve, no dispara y no lanza el rayo.
- [ ] El campo dura 0,8 s seguidos; si se agota, no se puede encender hasta que la barra vuelve a llenarse.
- [ ] Si la pulsación no puede encender el campo, el cañón se mueve y dispara, y el campo no se enciende hasta pulsar de nuevo.
- [ ] Cada disparo absorbido suma 5 y enciende una casilla de carga, hasta 5.
- [ ] Con la carga llena, cada disparo absorbido sigue sumando 5.
- [ ] `↑` y `W` lanzan el rayo solo con carga, y la dejan a 0. Con la tecla mantenida no se repite.
- [ ] El rayo con carga 1 mide 20 px de ancho y con carga 5, 68 px.
- [ ] El rayo destruye corazas de un golpe, borra disparos y multiplica por la carga los puntos de enemigos y nave nodriza.
- [ ] La nave nodriza aparece entre 15 y 22 s de juego y su número baja de 250 a 50.
- [ ] Completar la oleada `N` suma `100 × N`, conserva la carga y sube el nivel.
- [ ] Una nave nodriza en pantalla al completar la oleada desaparece sin sumar.
- [ ] Un impacto quita 1 vida, vacía la carga, detiene la acción 1,5 s y el cañón reaparece con 2 s de invulnerabilidad.
- [ ] Durante la invulnerabilidad los disparos enemigos atraviesan el cañón y el campo los sigue absorbiendo.
- [ ] Perder la tercera vida abre el modal.
- [ ] Si la formación llega a `y = 512` se abre el modal aunque queden vidas, y la barra no muestra corazones.
- [ ] Completar la oleada 8 suma 800 más 500 por vida restante y abre el modal.
- [ ] La puntuación no pasa de 9999999.
- [ ] Suenan los nueve sucesos de la tabla de sonido.

**Plataforma**

- [ ] `PAUSA`, `P` y cambiar de pestaña detienen la partida y el sonido; al reanudar no salta y la energía del campo no cambia.
- [ ] Al terminar se abre el modal con la puntuación de la barra.
- [ ] En el nombre del modal se pueden escribir `P`, `W`, `A`, `S`, `D` y espacios.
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
- **Sí:** cambiar los escudos por un campo activo, para que defenderse sea una jugada con riesgo. **No:** escudos fijos.
- **Sí:** el campo inmoviliza y tiene energía limitada. **No:** un campo permanente o que permita moverse, que anularía el peligro.
- **Sí:** encender el campo solo con una pulsación nueva, para que no salte sin que el jugador lo pida. **No:** que se encienda solo al recuperar energía.
- **Sí:** el rayo multiplica por la carga y perder una vida la vacía, para premiar quien aguanta. **No:** rayo de potencia fija.
- **Sí:** campaña de 8 oleadas con bono por vidas, para tener un objetivo alcanzable. **No:** oleadas sin fin ni jefe final.
- **Sí:** conservar la carga entre oleadas, porque premia guardar el rayo para la siguiente. **No:** vaciarla.
- **Sí:** sonido sintetizado y propio, porque se pidió sonido original. **No:** sin sonido ni archivos de audio.
- **Sí:** solo teclado, porque todas las acciones son teclas y el ratón daría ventaja al colocarse. **No:** ratón.

## Riesgos

| Riesgo                                                             | Mitigación                                                                  |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| El campo o el rayo quedan demasiado fuertes o inútiles sin probar. | Energía, carga y anchos están en constantes al principio del motor.         |
| El jugador no descubre el campo ni el rayo.                        | Ayuda en la oleada 1 y barras de carga y campo siempre visibles.            |
| Con final a las 8 oleadas, los mejores se acercan en el ranking.   | El multiplicador y la nave nodriza dan margen de puntuación entre partidas. |
| La pausa al abrir el modal corta el sonido final.                  | Aceptado.                                                                   |
| El navegador bloquea el audio antes de una interacción.            | El contexto se crea con la primera tecla.                                   |

## Qué **no** incluye este spec

- Otros juegos.
- Controles táctiles, ratón, silencio, skins, power-ups, jefes y modo sin fin.

Cada uno, si llega, va en su propio spec.
