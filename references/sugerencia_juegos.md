# Sugerencias de juegos

Juegos propuestos por el agente `game-planner`. Aquí decides cuáles quieres para futuros specs o implementaciones.

## Cómo usarlo

Cambia la columna **Estado** y, si quieres, explica el motivo en **Mis notas**. El motivo ayuda al agente a conocer tus gustos.

| Estado         | Significado                                                |
| -------------- | ---------------------------------------------------------- |
| `pendiente`    | Aún no lo has decidido.                                    |
| `me gusta`     | Te interesa para un futuro spec.                           |
| `rechazado`    | No lo quieres; el agente no vuelve a proponerlo.           |
| `implementado` | Ya está en la app (ver también [juegos.md](./juegos.md)). |

El agente lee este archivo antes de proponer juegos y copia tus decisiones a su memoria. Puede añadir filas nuevas, pero no cambia tu **Estado** ni tus **Mis notas**.

## Mis gustos

Escribe aquí preferencias generales (géneros, dificultad, cosas que no quieres).

-

## Sugerencias

**Fila** = ya existe, inactiva, en la tabla `games`. Los esfuerzos y reglas son propuestas, sin prototipo. Lista del 2027-01-01.

### Recomendación principal

| Estado      | Juego   | Id        | Categoría | Mecánica                                                       | Puntos / fin                                 | Esfuerzo   | Fila | Mis notas |
| ----------- | ------- | --------- | --------- | -------------------------------------------------------------- | -------------------------------------------- | ---------- | ---- | --------- |
| `rechazado` | RANARIA | `ranaria` | ARCADE    | Cruzar carriles y un río con troncos saltando por casillas     | Filas, nenúfares y tiempo / 3 vidas          | Medio-bajo | Sí   |           |

### Disparo y acción

| Estado      | Juego     | Id          | Categoría | Mecánica                                           | Puntos / fin                                  | Esfuerzo | Fila | Mis notas |
| ----------- | --------- | ----------- | --------- | -------------------------------------------------- | --------------------------------------------- | -------- | ---- | --------- |
| `me gusta` | INVASORES | `invasores` | SHOOTER   | Cañón contra una formación que baja, con escudos   | Enemigos y nave nodriza / 3 vidas o formación abajo | Bajo     | Sí   |           |
| `rechazado` | CÚPULA    | `cupula`    | SHOOTER   | Defender ciudades con explosiones encadenadas      | Misiles, cadenas y sobrantes / cae la última ciudad | Medio    | No   |           |
| `rechazado` | ENJAMBRE  | `enjambre`  | SHOOTER   | Arena: mover con WASD y disparar con las flechas   | Racha sin daño / 3 vidas                      | Medio    | No   |           |
| `me gusta` | ORUGA     | `oruga`     | SHOOTER   | Oruga segmentada que se divide entre hongos        | Segmentos, hongos y bichos / 3 vidas          | Medio    | No   |           |
| `me gusta` | FILO      | `filo`      | ARCADE    | Embestida cortante que devuelve proyectiles        | Enemigos y combos / 3 vidas                   | Alto     | No   |           |

### Puzle

| Estado      | Juego          | Id              | Categoría | Mecánica                                        | Puntos / fin                                  | Esfuerzo     | Fila | Mis notas |
| ----------- | -------------- | --------------- | --------- | ----------------------------------------------- | --------------------------------------------- | ------------ | ---- | --------- |
| `rechazado` | FUSIÓN ASTRAL  | `fusion-astral` | PUZZLE    | Fundir núcleos iguales en un tablero 4x4        | Suma de fusiones / sin movimientos            | Bajo         | No   |           |
| `me gusta` | CAUCE DE NEÓN  | `cauce`         | PUZZLE    | Colocar tuberías antes de que avance el plasma  | Tramos y cruces / no llegar a la longitud mínima | Medio        | No   |           |
| `rechazado` | CONSTELA       | `constela`      | PUZZLE    | Eliminar grupos contiguos del mismo color       | Tamaño del grupo al cuadrado / sin grupos     | Bajo         | No   |           |
| `rechazado` | SONDA          | `sonda`         | PUZZLE    | Despejar casillas y marcar minas por pistas     | Casillas y tiempo / pisar una mina            | Bajo a medio | No   |           |
| `rechazado` | ECO PRISMA     | `eco-prisma`    | PUZZLE    | Repetir una secuencia creciente de luces        | Secuencias y rapidez / primer error           | Bajo         | No   |           |

### Reflejos, plataformas, carreras y ritmo

| Estado      | Juego        | Id             | Categoría | Mecánica                                   | Puntos / fin                                    | Esfuerzo     | Fila | Mis notas |
| ----------- | ------------ | -------------- | --------- | ------------------------------------------ | ----------------------------------------------- | ------------ | ---- | --------- |
| `me gusta` | CÚSPIDE NEÓN | `cuspide`      | ARCADE    | Subir rebotando por plataformas            | Altura y orbes / caer de la pantalla            | Bajo         | No   |           |
| `me gusta` | PULSO FUGAZ  | `pulso-fugaz`  | ARCADE    | Corredor sin fin con gravedad invertible   | Distancia y maniobras apuradas / primer choque  | Bajo         | No   |           |
| `rechazado` | TURBO OCASO  | `turbo-ocaso`  | ARCADE    | Carrera en perspectiva con puntos de control | Distancia y adelantamientos / sin tiempo        | Medio        | No   |           |
| `me gusta` | ROCE CERO    | `roce-cero`    | ARCADE    | Esquivar láseres y ondas sin disparar      | Tiempo y roces / 3 impactos                     | Bajo a medio | No   |           |
| `me gusta` | COMPÁS LÁSER | `compas-laser` | ARCADE    | Ritmo con las flechas en cuatro carriles   | Precisión y combo / fin de pista o sin energía  | Alto         | No   |           |

### Pelota, territorio, versus y laberintos

| Estado      | Juego       | Id            | Categoría | Mecánica                                          | Puntos / fin                          | Esfuerzo     | Fila | Mis notas |
| ----------- | ----------- | ------------- | --------- | ------------------------------------------------- | ------------------------------------- | ------------ | ---- | --------- |
| `me gusta` | DUELO PIXEL | `duelo-pixel` | VERSUS    | Paletas contra una CPU que mejora y revisar contra opcion contra otra persona                  | Devoluciones y goles / 5 goles encajados | Bajo         | Sí   |           |
| `me gusta` | GLOTÓN      | `gloton`      | ARCADE    | Laberinto con cuatro espectros que persiguen      | Puntos y espectros en cadena / 3 vidas | Medio-alto   | Sí   |           |
| `me gusta` | ESTELAS     | `estelas`     | VERSUS    | Motos de luz que dejan un muro; encerrar rivales  | Supervivencia y rivales / 3 vidas     | Medio-bajo   | No   |           |
| `rechazado` | CERCADO     | `cercado`     | ARCADE    | Reclamar área trazando líneas                     | Área capturada / 3 vidas              | Alto         | No   |           |
| `me gusta` | POLVORÍN    | `polvorin`    | ARCADE    | Cargas con temporizador en un laberinto destructible | Muros, guardianes y tiempo / 3 vidas  | Medio        | No   |           |

## Avisos

- `duelo-pixel`: su descripción en la base de datos promete partida local para dos jugadores. Eso no da una puntuación individual, así que convendría dejar solo el modo contra la CPU y corregir el texto.
