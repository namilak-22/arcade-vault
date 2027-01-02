# Plantilla: spec de un juego

Lo que va entre `<>` se sustituye. Las líneas que empiezan por `>>` son notas para quien escribe y no van en el spec.

---

# SPEC <NN> — Juego: <TÍTULO>

> **Status:** Borrador
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 11
> **Date:** <AAAA-MM-DD>
> **Objective:** <Una frase: hacer jugable TÍTULO, con su leaderboard.>

**Estados válidos:** `Borrador`, `En revisión`, `Aprobado`, `Implementado`, `Obsoleto`.

---

## Contexto

- Reglas de integración: `.agents/skills/nuevo-juego/contrato.md`. Es parte de este spec.
- <Origen: ruta de la referencia y sus archivos, o «juego nuevo, sin referencia».>
- <Fila del catálogo: existente e inactiva, o nueva.>
- Antes de escribir código hay que leer las guías que pide `AGENTS.md`.

>> Si cambia algo de un spec anterior, añade una tabla «Antes | Desde este spec».

## Scope

**In:**

- Motor de <juego> en `lib/engines/<archivo>.ts` y su clave `<id>` en `ENGINES`.
- <Ajustes de la plataforma que este juego necesita.>
- Controles táctiles: <botones, arrastre o deslizamiento>.
- <Assets en `public/assets/<id>/`.>
- Migración que <activa o crea> la fila `<id>`.
- Puntuaciones y rankings con lo que ya existe.
- Controles en `README.md` y ficha del juego en `references/juegos.md`.

**Fuera de alcance (para futuros specs):**

- Mando físico y jugar en horizontal.
- Protección contra trampas.
- <Extras del original que no se portan.>

## Data model

No hay tablas ni columnas nuevas. Las puntuaciones usan `saveScore` con `gameId: "<id>"`.

```ts
// lib/engines/registry.ts
<id>: { create: create<Juego>, width: <ancho>, height: <alto>, touch: <controles> },
```

```sql
<SQL de la migración>
```

## Reglas del juego

>> Con referencia: «Las de `<ruta>`», más una lista de lo que cambia o se quita.
>> Desde cero: todo con cifras concretas.

- **Objetivo:** <…>
- **Entidades y movimiento:** <…>
- **Puntuación:** <…>
- **Niveles:** <…>
- **Vidas:** <cifra, o «no tiene».>
- **Fin de partida:** <derrota y, si existe, victoria.>

## Controles

| Teclado o ratón | Táctil        | Acción |
| --------------- | ------------- | ------ |
| <…>             | <botón/gesto> | <…>    |

## Pantalla

- Canvas de <ancho>×<alto>.
- La barra muestra <puntuación, nivel y vidas>.
- El canvas dibuja <lo demás>.
- Textos del canvas en táctil: <texto con teclado → texto táctil, o «ninguno».>

## Implementation plan

Cada paso deja la aplicación ejecutable. Hasta la migración el juego responde 404: los pasos anteriores se comprueban con build y lint.

1. Crear `lib/engines/<archivo>.ts` con las constantes, las entidades y el estado.
2. Añadir la actualización y las reglas.
3. Añadir el dibujo<, y copiar y cargar los assets>.
4. Añadir la entrada (con `press`, `release` y, si hay arrastre, `aim`), los textos táctiles, el bucle, `pause`, `resume`, `restart`, `destroy` y los dos avisos.
5. Registrar el motor en `ENGINES`, con `touch`.
6. <Solo fila nueva: añadir la portada `.cover-<id>` con `/frontend-design`.>
7. Escribir la migración, mostrarla, esperar confirmación y aplicarla. Desde aquí se puede jugar.
8. <Ajustar la plataforma: un paso por cambio.>
9. Actualizar `README.md` (controles, juegos y migraciones) y `references/juegos.md`.

## Acceptance criteria

**Build**

- [ ] `npm run build` termina sin errores.
- [ ] `npx eslint app components lib` termina sin errores.
- [ ] La consola no muestra errores ni avisos de hidratación en `/juegos/<id>/jugar`.

**Juego**

- [ ] La partida empieza con <valores iniciales de la barra>.
- [ ] <Un criterio por regla, control y condición de fin, comprobable con sí o no.>

**Plataforma**

- [ ] `PAUSA`, `P` y cambiar de pestaña detienen la partida; al reanudar no salta.
- [ ] Al terminar se abre el modal con la puntuación de la barra.
- [ ] En el nombre del modal se pueden escribir `P` y espacios.
- [ ] `FIN` abre el modal y `JUGAR DE NUEVO` empieza de cero.
- [ ] Tras entrar y salir varias veces, cada pulsación actúa una sola vez.
- [ ] Fuera del reproductor, las flechas y `Espacio` desplazan la página.
- [ ] Emulando un celular en vertical se juega una partida completa solo con el dedo.
- [ ] <Un criterio por botón o gesto.>
- [ ] En táctil el canvas no menciona teclas ni ratón.
- [ ] En pausa y con el modal abierto, los controles no mueven nada.
- [ ] A 390×664 y a 360×640 se ven barra, juego y controles sin desplazarse.
- [ ] En escritorio no aparecen controles táctiles.

**Catálogo y leaderboard**

- [ ] El juego aparece en inicio, biblioteca y salón.
- [ ] Guardar crea una fila en `scores` con `game_id = '<id>'`.
- [ ] El detalle y el salón muestran la fila sin recargar, con `best` y `plays` al día.

**Sin regresiones**

- [ ] ROCAS se juega y guarda como antes.
- [ ] `references/` no tiene cambios.

## Decisions

- **Sí:** <lo elegido y por qué>. **No:** <lo descartado y por qué>.

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| <…>    | <…>        |

## Qué **no** incluye este spec

- Otros juegos.
- <…>

Cada uno, si llega, va en su propio spec.
