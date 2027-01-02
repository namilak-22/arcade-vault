---
name: nuevo-juego
description: Diseña el spec de un juego nuevo para Arcade Vault, con su motor, su leaderboard y su alta en el catálogo. Parte de una carpeta de references/started-games o de una idea desde cero. No escribe código; deja el spec en Borrador para /spec-impl.
disable-model-invocation: true
argument-hint: "[carpeta de referencia o idea del juego]"
allowed-tools: Read, Glob, Grep, Write, AskUserQuestion, Bash(ls:*), Bash(cat:*), Bash(date:*)
---

# /nuevo-juego — Spec de un juego para Arcade Vault

Pedido: `$ARGUMENTS`

## Contexto de la sesión

Fecha de hoy (úsala en el spec, no la supongas):
!`date +%F`

Specs que ya existen:
!`ls specs/`

Juegos de referencia:
!`ls references/started-games/`

Motores registrados:
!`cat lib/engines/registry.ts`

---

Esta skill produce **un spec y nada más**. El usuario lo revisa, lo aprueba y ejecuta `/spec-impl`.

## Reglas fijas

- No escribas código.
- No toques la base de datos. Las lecturas por MCP sí se permiten.
- No modifiques `references/`.
- No marques el spec como `Aprobado`. Ese cambio es del usuario.
- Un juego por spec. Si piden varios, elige uno con el usuario y deja el resto para después.
- Responde en español.

## 1. Origen del juego

Resuelve el pedido:

- **Referencia:** una carpeta de `references/started-games/`, por nombre, número o parte del nombre (`02`, `tetris`), u otra ruta con código de un juego.
- **Desde cero:** el pedido describe una idea y no hay carpeta que coincida.

Si el pedido está vacío, pregunta cuál de las dos y muestra las referencias disponibles. Si ya hay un motor o un spec para ese juego, dilo y detente.

## 2. Contexto

Lee antes de preguntar:

1. `contrato.md`, en la carpeta de esta skill. Son las reglas que todo juego cumple.
2. El código vigente que cita el contrato. Manda el código, no el texto de specs antiguos.
3. `supabase/migrations/`, para saber qué filas tiene `games` y cuáles están activas. Si el MCP de Supabase responde, confírmalo con una consulta de lectura.

**Con referencia**, lee además su `CLAUDE.md`, su `README.md`, todo su código y la lista de assets. Haz un inventario:

- Reglas, puntuación, niveles, vidas y condiciones de fin.
- Controles de teclado y ratón, y táctiles si los tiene.
- Tamaño del canvas y elementos que viven en el HTML fuera de él.
- Assets y sonidos.
- Lo que choca con la plataforma, según la sección «Al portar» del contrato.

El código manda sobre el README. Si se contradicen, dilo.

**Desde cero**, no hay inventario: el reglamento completo se define en el paso 3.

## 3. Preguntas

Usa `AskUserQuestion`, en bloques, con tu recomendación primero. Pregunta solo lo que no se pueda deducir del código.

- **Catálogo:** ¿activar una fila existente o crear una nueva? Si una fila inactiva describe este juego, recomiéndala.
- **Reglas** (siempre desde cero): objetivo, puntuación, niveles, vidas y condición de fin, incluida la victoria.
- **Presentación:** controles, aspecto, tamaño del canvas y sonido.
- **Controles táctiles** (siempre): qué envía cada dirección de la cruceta y los botones `A` y `B`, si hay diagonales o repetición y qué textos del canvas cambian. El mando es estándar y obligatorio: sigue la sección «Controles táctiles» del contrato.
- **Extras del original:** cuáles se conservan y cuáles se quitan.

Sigue preguntando hasta poder responder sin suponer:

1. ¿Qué archivos aparecen o cambian?
2. ¿Cómo se juega, con teclado y con el dedo, y cuándo termina una partida?
3. ¿Cómo se comprueba que está terminado?

## 4. Escribir el spec

- Usa `template.md`, en la carpeta de esta skill.
- Ruta: `specs/NN-juego-<id>.md`. `NN` es el siguiente número libre; `<id>` es el id en `games`.
- Estado `Borrador` y la fecha de arriba.
- Escribe las reglas con cifras concretas. Desde cero, el spec es la única definición del juego.
- Con referencia, cita el archivo original y lista solo lo que cambia o se quita. No repitas las cifras que ya están en su código.
- Borra los huecos y las notas de la plantilla que no apliquen.

## 5. Detenerse

Di dónde quedó el spec y los pasos que siguen:

1. Revisarlo.
2. Cambiar el estado a `Aprobado`.
3. Ejecutar `/spec-impl NN-juego-<id>`.

No ofrezcas implementarlo.
