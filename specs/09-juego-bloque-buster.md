# SPEC 09 — Juego: BLOQUE BUSTER

> **Status:** Implementado
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 08
> **Date:** 2026-12-31
> **Objective:** Hacer jugable BLOQUE BUSTER, un port de «Rebote», el Arkanoid de referencia, con su leaderboard.

**Estados válidos:** `Borrador`, `En revisión`, `Aprobado`, `Implementado`, `Obsoleto`.

---

## Contexto

- Reglas de integración: `.agents/skills/nuevo-juego/contrato.md`. Es parte de este spec.
- Origen: `references/started-games/03-arkanoid/` (`game.js`, `assets/spritesheet.js`, `assets/spritesheet-breakout.png` y los dos sonidos de `assets/sounds/`).
- Fila del catálogo: `bloque-buster`, existente e inactiva. Conserva sus textos y su portada (`.cover-bricks`).
- Antes de escribir código hay que leer las guías que pide `AGENTS.md`.

Cambios respecto a specs anteriores:

| Antes                                | Desde este spec                                  |
| ------------------------------------ | ------------------------------------------------ |
| Ningún juego tiene sonido ni assets. | BLOQUE BUSTER carga una hoja de sprites y suena. |
| Los juegos se manejan con teclado.   | BLOQUE BUSTER admite además el ratón.            |

## Scope

**In:**

- Motor en `lib/engines/arkanoid.ts` (`createArkanoid`) y su clave `bloque-buster` en `ENGINES`.
- Coordenadas de los sprites en `lib/engines/arkanoid-sprites.ts`, a partir de `assets/spritesheet.js`.
- Assets en `public/assets/bloque-buster/`: `spritesheet-breakout.png`, `ball-bounce.mp3` y `break-sound.mp3`.
- Los 5 niveles, los bloques grises, la animación de desmoronamiento y los sonidos.
- Teclado y ratón.
- Migración que activa la fila `bloque-buster`.
- Puntuaciones y rankings con lo que ya existe.
- Controles, crédito de los sprites y migración en `README.md`.

**Fuera de alcance (para futuros specs):**

- Controles táctiles y mando.
- Protección contra trampas.
- Control de volumen o silencio.
- Aspecto alternativo y botón `SKIN`.
- Power-ups, niveles nuevos o niveles en bucle.
- Bono por vidas al ganar.

## Data model

No hay tablas, columnas ni tipos nuevos. Las puntuaciones usan `saveScore` con `gameId: "bloque-buster"`.

```ts
// lib/engines/registry.ts
"bloque-buster": { create: createArkanoid, width: 800, height: 600, lives: 3 },
```

```sql
update public.games set active = true where id = 'bloque-buster';
```

## Reglas del juego

Las de `references/started-games/03-arkanoid/game.js` y `assets/spritesheet.js`: niveles, velocidades, anchos de paleta, saque, ángulos de rebote, colisiones, bloques grises, puntuación, vidas, desmoronamiento y sonidos. Sus cifras no se repiten aquí.

- **Objetivo:** romper los muros de los 5 niveles con la máxima puntuación.
- **Niveles:** 5, sin bucle.
- **Vidas:** 3 al empezar, una más al completar cada nivel intermedio, con máximo de 5.
- **Fin de partida:** derrota al perder la última vida. Victoria al romper el último bloque del nivel 5, cuando termina su animación. En los dos casos se llama a `onGameOver`.
- **Puntuación máxima:** 2760, la suma de todos los bloques (600, 320, 480, 520 y 840 por nivel).

### Flujo

- La partida empieza con la pelota pegada a la paleta, esperando el saque. No hay pantalla de inicio.
- Tras perder una vida se vuelve a esperar el saque.
- Al completar los niveles 1 a 4 se dibuja en el canvas «Nivel N completado» y la indicación para continuar con `Espacio` o clic, sin la línea de puntos del original.
- `restart()` vuelve al nivel 1 con 0 puntos y 3 vidas.

### Lo que se quita del original

- Pantallas de inicio, pausa, victoria y derrota, y el reinicio con `Espacio` o clic al terminar.
- Marcador de puntos, nivel y vidas.
- `P` y `Escape`, y la pausa por `blur` y `visibilitychange`. El `blur` que olvida las teclas mantenidas se conserva.
- Globales, `document.getElementById`, `index.html` y `styles.css`.

### Sonido

- Cada golpe suena en una copia, como en el original. El motor recuerda las copias que están sonando.
- `pause()` y `destroy()` las detienen. Al reanudar no continúan.
- Un `play()` rechazado no interrumpe la partida.

### Carga de la imagen

- El motor carga la hoja dentro de `createArkanoid` y avisa con `onStats` sin esperarla.
- Hasta que carga no se dibujan sprites y no se puede sacar.
- `destroy()` a mitad de la carga no deja nada en marcha.

## Controles

| Tecla o gesto    | Acción                                  |
| ---------------- | --------------------------------------- |
| `←` `→`, `A` `D` | Mover la paleta                         |
| Mover el ratón   | La paleta sigue al cursor               |
| `Espacio`, clic  | Sacar y continuar al siguiente nivel    |
| `P`              | Pausar y reanudar (es de la plataforma) |

- Una tecla mantenida de `Espacio` no saca ni continúa de nuevo.
- El teclado y el ratón se ignoran en pausa y con la partida terminada.
- Sin pausa y sin terminar la partida, `←`, `→`, `A`, `D` y `Espacio` se capturan con `preventDefault`. Con `Cmd`, `Ctrl` o `Alt` no se capturan.
- El movimiento del ratón se escucha en `window`, para que la paleta siga al cursor fuera del canvas. El clic, solo el botón izquierdo, se escucha en el canvas.
- La posición del ratón se convierte a coordenadas del canvas, teniendo en cuenta la escala y las franjas de `object-fit: contain`.

## Pantalla

- Canvas de 800×600.
- La franja superior de 40 px, donde estaba el marcador, se dibuja vacía como pared. El techo sigue en `y = 40` y la geometría del campo no cambia.
- El canvas dibuja el campo, los bloques, la paleta, la pelota, el desmoronamiento y los mensajes.
- Mientras la pelota espera el saque, se muestra en texto pequeño «ESPACIO o clic para sacar», sin tapar bloques ni paleta.
- La barra del reproductor muestra puntuación, vidas y nivel.
- `components/game-player.tsx` y `components/keyboard-notice.tsx` no cambian. El aviso táctil sirve igual: sus flechas y barra espaciadora son controles de este juego.

## Implementation plan

Cada paso deja la aplicación ejecutable. Hasta la migración el juego responde 404: los pasos anteriores se comprueban con build y lint.

1. Copiar la hoja de sprites y los dos sonidos a `public/assets/bloque-buster/`.
2. Crear `lib/engines/arkanoid-sprites.ts` con los datos de los sprites, sin APIs del navegador.
3. Crear `lib/engines/arkanoid.ts` con las constantes, los niveles y el estado.
4. Añadir la actualización y las reglas.
5. Añadir la carga de la imagen y el dibujo, incluido el tinte de la rotura gris.
6. Añadir la entrada, el bucle, el sonido, `pause`, `resume`, `restart`, `destroy` y los dos avisos.
7. Registrar el motor en `ENGINES`.
8. Escribir la migración, mostrarla, esperar confirmación y aplicarla. Desde aquí se puede jugar.
9. Actualizar `README.md`: en «Juegos», BLOQUE BUSTER, sus controles, el ratón y el crédito «Sprites de Petraheim», y corregir las frases que hablan de dos juegos; en «Preparar Supabase», la migración nueva. «Catálogo de 8 juegos» no cambia.

Para comprobar los niveles altos y la victoria se puede cambiar el nivel inicial de forma temporal. El cambio se revierte antes de terminar.

## Acceptance criteria

**Build**

- [x] `npm run build` termina sin errores.
- [x] `npx eslint app components lib` termina sin errores.
- [x] La consola no muestra errores ni avisos de hidratación en `/juegos/bloque-buster/jugar`.

**Juego**

- [x] La partida empieza con puntuación 0, 3 vidas y nivel 01, con la pelota sobre la paleta y la ayuda de saque visible.
- [x] `Espacio` y el clic izquierdo sacan, y la ayuda desaparece.
- [x] La paleta se mueve con `←`, `→`, `A`, `D` y el ratón, sin salirse del campo.
- [x] Con la ventana a distintos tamaños, el centro de la paleta queda bajo el cursor.
- [x] La pelota rebota en las paredes, en la franja superior y en la paleta, con un ángulo según el punto de impacto.
- [x] Un bloque de color se rompe de un golpe, se desmorona en su color y suma 10.
- [x] Un bloque gris se agrieta al primer golpe, y al segundo se rompe en gris y suma 20.
- [x] Suena el rebote al chocar y la rotura al romper un bloque.
- [x] Al caer la pelota se pierde una vida y se espera un nuevo saque.
- [x] Al completar un nivel del 1 al 4 aparece el mensaje y se gana una vida, sin pasar de 5.
- [x] `Espacio` o clic cargan el nivel siguiente, y la barra muestra su número.
- [x] Cada nivel tiene la forma, la velocidad y el ancho de paleta del original.
- [x] Al perder la última vida se abre el modal.
- [x] Al romper el último bloque del nivel 5 se ve su animación y después se abre el modal.
- [x] Romper todos los bloques de los niveles 1 a 5 suma 600, 320, 480, 520 y 840 puntos.

**Plataforma**

- [x] `PAUSA`, `P` y cambiar de pestaña detienen la partida y el sonido; al reanudar no salta.
- [x] En pausa y con el modal abierto, el ratón no mueve la paleta.
- [x] Al terminar se abre el modal con la puntuación de la barra.
- [x] En el nombre del modal se pueden escribir `P`, `A`, `D` y espacios.
- [x] `FIN` abre el modal y `JUGAR DE NUEVO` empieza de cero.
- [x] Tras entrar y salir varias veces, cada pulsación actúa una sola vez y cada golpe suena una sola vez.
- [x] Fuera del reproductor, las flechas y `Espacio` desplazan la página.
- [x] Emulando un dispositivo táctil aparece el aviso y no hay canvas.

**Catálogo y leaderboard**

- [x] BLOQUE BUSTER aparece en inicio, biblioteca y salón.
- [x] Guardar crea una fila en `scores` con `game_id = 'bloque-buster'`.
- [x] El detalle y el salón muestran la fila sin recargar, con `best` y `plays` al día.

**Sin regresiones**

- [x] ROCAS y CAÍDA se juegan y guardan como antes.
- [x] `references/` no tiene cambios.

## Decisions

- **Sí:** activar la fila `bloque-buster`, que ya describe este juego. **No:** crear otra fila.
- **Sí:** dejar sus textos, porque «neón» y «racha» son ambientación. **No:** corregirlos en la migración.
- **Sí:** victoria en el nivel 5, como el original. **No:** niveles en bucle ni bono por vidas.
- **Sí:** sprites originales, con crédito. **No:** dibujo neón ni skins.
- **Sí:** sonido como en el original. **No:** botón de silencio.
- **Sí:** techo en `y = 40` con la franja dibujada. **No:** canvas de 800×560 ni techo en `y = 0`.
- **Sí:** teclado y ratón. **No:** solo teclado.
- **Sí:** ayuda de saque, porque ya no hay pantalla de inicio. **No:** campo sin indicaciones.

## Riesgos

| Riesgo                                                              | Mitigación                                                          |
| ------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Con un máximo de 2760, los mejores jugadores empatan en el ranking. | Aceptado: se conserva el final del original.                        |
| La imagen no carga y la partida no puede empezar.                   | Se registra el error en la consola. `SALIR` sigue funcionando.      |
| La pausa al abrir el modal corta el sonido del último bloque.       | Aceptado.                                                           |
| El navegador bloquea el audio antes de una interacción del usuario. | El saque ya es una interacción, y el rechazo de `play()` se ignora. |

## Qué **no** incluye este spec

- Otros juegos.
- Controles táctiles, silencio, skins y power-ups.

Cada uno, si llega, va en su propio spec.
