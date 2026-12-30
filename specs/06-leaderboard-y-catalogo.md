# SPEC 06 — Catálogo y leaderboard en Supabase

> **Status:** implementado
> **Depends on:** SPEC 01, SPEC 04, SPEC 05
> **Date:** 2026-12-30
> **Objective:** Guardar en Supabase el catálogo de juegos y las puntuaciones de ROCAS, y mostrar rankings reales en la app.

**Estados válidos:** `Borrador`, `En revisión`, `Aprobado`, `Implementado`, `Obsoleto`.

---

## Contexto

- La base de Supabase no tiene tablas en `public` ni migraciones.
- El catálogo vive en `lib/games.ts`. `best` y `plays` son cifras inventadas.
- `/salon` y el detalle muestran puntuaciones falsas de `lib/scores.ts`.
- El reproductor guarda en `av_scores` (`lib/storage.ts`) y ninguna pantalla lo lee.
- El login es simulado. Cualquiera puede usar cualquier nombre.
- `lib/supabase/server.ts` llama a `cookies()`, así que no se puede usar dentro de `use cache`.
- Antes de escribir código hay que leer las guías que pide `AGENTS.md`. Están en `node_modules/next/dist/docs/app/`:
  - `getting-started/caching.md` y `getting-started/mutating-data.md`.
  - `api-reference/directives/use-cache.md`.
  - `api-reference/functions/cacheLife.md`, `cacheTag.md`, `updateTag.md`, `connection.md` y `generate-static-params.md`.
  - `api-reference/file-conventions/error.md`.
  - `guides/environment-variables.md`.
- Antes de crear las tablas hay que leer las guías actuales de Supabase sobre RLS, claves de API y vistas.

Este spec cambia estos puntos de specs anteriores, que no se editan:

| Antes                                                    | Desde este spec                                    |
| -------------------------------------------------------- | -------------------------------------------------- |
| SPEC 01: el catálogo y los rankings son datos simulados. | Salen de Supabase.                                 |
| SPEC 01: las puntuaciones se guardan en `av_scores`.     | Se guardan en `scores`. `av_scores` desaparece.    |
| SPEC 04: no hay tablas ni clave secreta.                 | Hay dos tablas, una vista y `SUPABASE_SECRET_KEY`. |
| SPEC 04: `npm run build` funciona sin `.env.local`.      | El build necesita las variables de Supabase.       |
| SPEC 05: guardar añade una entrada a `av_scores`.        | Guardar inserta una fila en `scores`.              |

## Scope

**In:**

- Tablas `games` y `scores`, vista `game_stats` y políticas RLS.
- Los 8 juegos actuales como datos iniciales.
- SQL en `supabase/migrations/`, aplicado al proyecto remoto por MCP.
- Tipos TypeScript generados de la base.
- Lectura del catálogo desde Supabase en inicio, biblioteca, detalle, reproductor y salón.
- `best` y `plays` calculados a partir de las puntuaciones.
- Guardado de puntuaciones de ROCAS con una Server Action.
- Rankings reales en `/salon` y en el detalle.
- Fila `TU MEJOR MARCA` real en `/salon`.
- Caché con `use cache` e invalidación al guardar.
- Estados vacío, cargando y de error.
- Quitar el guardado en los 7 juegos simulados.
- Borrar `lib/scores.ts`, `lib/storage.ts` y el array `GAMES`.

**Fuera de alcance (para futuros specs):**

- Autenticación real.
- Protección contra trampas: validar la partida en el servidor y limitar la frecuencia de envío.
- Puntuaciones de los 7 juegos sin motor.
- Los bloques `ÚLTIMAS PUNTUACIONES`, `TOP JUGADORES · HOY` y las cifras de la portada.
- Actualización de rankings en vivo (Realtime).
- Contar partidas terminadas sin guardar.
- Migrar las entradas antiguas de `av_scores`.
- Panel para editar juegos.
- Paginación del ranking.
- Supabase local con la CLI y Docker.

## Data model

### Base de datos

```sql
games (
  id          text primary key,      -- "rocas", "caida", …
  title       text not null,
  short       text not null,
  long        text not null,
  cat         text not null,         -- ARCADE | PUZZLE | SHOOTER | VERSUS
  cover       text not null,         -- clase CSS
  color       text not null,         -- cyan | magenta | yellow | green
  sort_order  smallint not null unique
)

scores (
  id          bigint generated always as identity primary key,
  game_id     text not null references games (id),
  name        text not null,         -- 1 a 10 caracteres
  score       integer not null,      -- 0 a 9999999
  created_at  timestamptz not null default now()
)
-- índice: (game_id, score desc, created_at)

game_stats  -- vista con security_invoker: columnas de games + best y plays
```

- `best` es el máximo de `score` del juego, o `null` si no hay filas.
- `plays` es el número de filas del juego.
- Los valores de `cat` y `color`, el largo de `name` y el rango de `score` se comprueban con `check`.
- RLS activado en las dos tablas.
- `anon` y `authenticated` pueden leer `games` y `scores`.
- Ningún rol público puede insertar, actualizar ni borrar. Solo escribe la clave secreta.

### Código

```ts
// lib/games.ts — conserva Category y CATS; desaparece GAMES
export type Game = {
  id: string;
  title: string;
  short: string;
  long: string;
  cat: Category;
  cover: string;
  color: "cyan" | "magenta" | "yellow" | "green";
  best: number | null;
  plays: number;
};

// lib/leaderboard.ts
export type ScoreRow = {
  rank: number;
  name: string;
  score: number;
  date: string;
}; // DD/MM/AAAA, UTC
```

| Archivo                            | Contenido                                                             |
| ---------------------------------- | --------------------------------------------------------------------- |
| `lib/supabase/database.types.ts`   | Tipos generados.                                                      |
| `lib/supabase/public.ts`           | Cliente con la clave publishable y sin cookies, para `use cache`.     |
| `lib/supabase/admin.ts`            | Cliente con la clave secreta. Importa `server-only`.                  |
| `lib/catalog.ts`                   | `getGames()` y `getGame(id)`.                                         |
| `lib/leaderboard.ts`               | `ScoreRow` y `getTopScores(gameId, limit)`.                           |
| `app/juegos/[id]/jugar/actions.ts` | Server Action `saveScore`. Responde `{ ok: true }` o `{ ok: false }`. |
| `app/error.tsx`                    | Error de carga con botón para reintentar.                             |

Variable de entorno nueva:

| Variable              | Obligatoria | Valor                                         |
| --------------------- | ----------- | --------------------------------------------- |
| `SUPABASE_SECRET_KEY` | Sí          | Clave secreta (`sb_secret_…`). Solo servidor. |

## Implementation plan

Cada paso deja la aplicación ejecutable.

1. Crear en `supabase/migrations/` el SQL de las tablas, el índice, la vista y las políticas. Aplicarlo por MCP.
2. Crear en `supabase/migrations/` el SQL con los 8 juegos, con el texto actual de `lib/games.ts` y su orden. Aplicarlo por MCP.
3. Generar `lib/supabase/database.types.ts` y tipar los clientes existentes.
4. Añadir `SUPABASE_SECRET_KEY` a `.env.template`. El usuario la añade a `.env.local`.
5. Crear `lib/supabase/public.ts` y `lib/supabase/admin.ts`.
6. Crear `lib/catalog.ts` y `app/error.tsx`.
7. Pasar detalle y reproductor a `getGame()`, incluido `generateStaticParams`. Adaptar `best` y `plays` a los tipos nuevos en el detalle.
8. Pasar inicio, biblioteca y salón a `getGames()`. La página de servidor entrega los juegos como props. Adaptar `best` en las tarjetas.
9. Borrar `GAMES` de `lib/games.ts`.
10. Crear `lib/leaderboard.ts`.
11. Crear la Server Action `saveScore`.
12. Conectar el modal de `components/game-player.tsx` con la acción. Ocultar el guardado en juegos sin motor. Borrar `lib/storage.ts`.
13. Mostrar el ranking real en el detalle, con su estado vacío y de error.
14. Mostrar el ranking real en `/salon`, con su estado vacío y de error. `app/salon/page.tsx` entrega las 12 filas de cada juego como props.
15. Hacer real la fila `TU MEJOR MARCA`. Borrar `lib/scores.ts`.

Los estados nuevos de los pasos 6, 12, 13 y 14 se diseñan con `/frontend-design`.

## Comportamiento que hay que respetar

**Guardado**

- La acción valida los datos, aunque el navegador ya los haya validado.
- Solo acepta juegos que estén en `ENGINES`. Hoy es `rocas`.
- El nombre se recorta, se pasa a mayúsculas y debe tener de 1 a 10 caracteres.
- La puntuación debe ser un entero de 0 a 9999999.
- Tras insertar llama a `updateTag("scores")`.
- El detalle de un fallo se registra en el servidor y no llega al navegador.
- Mientras guarda, el botón muestra `GUARDANDO…` y está deshabilitado.
- Si falla, el modal muestra el error y permite reintentar sin perder nombre ni puntuación.
- Si se pulsa `JUGAR DE NUEVO` antes de la respuesta, esta no marca la partida nueva como guardada.
- La respuesta de la acción no reinicia el motor ni cierra el modal.

**Ranking**

- Una fila por partida. Un nombre puede repetirse.
- Se ordena por `score` descendente. En empate gana la fila más antigua.
- El salón muestra 12 filas y el detalle 10.
- El servidor carga las 12 filas de todos los juegos. Cambiar de pestaña en el salón no consulta la base.
- Sin filas, se muestra `AÚN NO HAY PUNTUACIONES`.
- Con 1 o 2 filas, los huecos del podio muestran `---`.
- `TU MEJOR MARCA` busca con el cliente de navegador la mejor fila con el nombre de la sesión en el juego elegido.
- Antes de buscar, el nombre de la sesión se normaliza como al guardar: recortado, en mayúsculas y con 10 caracteres como máximo.
- Su rango es el puesto real en el ranking completo, aunque pase de 12.
- Sin sesión, sin marca o si la consulta falla, la fila no se muestra.

**Catálogo**

- Los juegos se muestran por `sort_order`.
- Un juego sin puntuaciones muestra `—` como mejor puntuación y `0` partidas.
- Un id que no existe muestra la página 404.

**Caché y errores**

- Las lecturas del catálogo llevan las etiquetas `games` y `scores`. Las de rankings, `scores`.
- Las dos usan `cacheLife("minutes")`, para recoger cambios hechos fuera de la app.
- Las funciones con `use cache` lanzan el error. Se captura fuera de ellas.
- Un error nunca se guarda en caché ni queda fijado en una página prerenderizada. Antes de mostrarlo se llama a `await connection()`.
- Si falla un ranking, el resto de la página funciona y aparece un botón para reintentar.
- Si falla el catálogo, se muestra `app/error.tsx`.

## Acceptance criteria

**Build**

- [ ] `npm run build` termina sin errores con `.env.local`.
- [ ] `npm run lint` termina sin errores.
- [ ] La consola no muestra errores ni avisos de hidratación en `/`, `/biblioteca`, `/salon`, `/juegos/rocas` y `/juegos/rocas/jugar`.
- [ ] `.env.template` contiene `SUPABASE_SECRET_KEY` sin valor.
- [ ] El JavaScript de `.next/static` no contiene la clave secreta.

**Base de datos**

- [ ] `games` tiene 8 filas y `scores` empieza vacía.
- [ ] Las dos tablas tienen RLS activado.
- [ ] Un `insert` en `scores` con la clave publishable es rechazado.
- [ ] Un `update` y un `delete` con la clave publishable no cambian filas.
- [ ] Los asesores de seguridad de Supabase no reportan problemas sobre estas tablas ni la vista.
- [ ] El SQL aplicado está en `supabase/migrations/`.

**Catálogo**

- [ ] Inicio, biblioteca y salón muestran los juegos en el mismo orden que antes.
- [ ] La búsqueda y los filtros de la biblioteca funcionan.
- [ ] Cambiar un título en la base se ve en la app en pocos minutos, sin desplegar.
- [ ] `/juegos/no-existe` muestra la página 404.
- [ ] `lib/games.ts` no contiene datos de juegos.

**Guardado**

- [ ] Guardar en ROCAS crea una fila con `game_id = 'rocas'`, el nombre y la puntuación de la barra.
- [ ] Tras guardar, el detalle y el salón muestran la fila sin recargar el navegador.
- [ ] Tras guardar, `best` y `plays` de ROCAS reflejan la fila nueva.
- [ ] Tras guardar, el modal sigue abierto con `PUNTUACIÓN GUARDADA` y la misma puntuación, sin reiniciar la partida.
- [ ] Un nombre vacío no se guarda y el modal lo indica.
- [ ] Con una clave secreta inventada, el modal muestra el error y permite reintentar.
- [ ] El modal de `/juegos/caida/jugar` no tiene campo de nombre ni botón de guardar.
- [ ] La app ya no escribe `av_scores`.

**Rankings**

- [ ] Sin puntuaciones, el salón y el detalle muestran `AÚN NO HAY PUNTUACIONES`.
- [ ] Con 2 filas, el tercer hueco del podio muestra `---`.
- [ ] Dos puntuaciones iguales aparecen con la más antigua primero.
- [ ] Con sesión y una marca en el puesto 13 o peor, `TU MEJOR MARCA` muestra su puesto real.
- [ ] Sin sesión no aparece `TU MEJOR MARCA`.
- [ ] Si falla la lectura de `scores`, el detalle conserva el botón `JUGAR AHORA` y muestra el error.
- [ ] No quedan nombres inventados en el salón ni en el detalle.

## Decisions

- **Sí:** catálogo y leaderboard en un solo spec. **No:** dos specs; se prefirió entregarlos juntos.
- **Sí:** la base es la única fuente del catálogo. **No:** mantener `GAMES` en el código.
- **Sí:** `best` y `plays` calculados. **No:** columnas con las cifras inventadas.
- **Sí:** `plays` cuenta puntuaciones guardadas. **No:** contar cada partida; pide otra tabla o un contador.
- **Sí:** Server Action con clave secreta. **No:** insert público con clave publishable, que se salta la validación.
- **No:** autenticación antes del leaderboard. Irá en su propio spec.
- **Sí:** solo ROCAS guarda. **No:** guardar las puntuaciones aleatorias de la simulación.
- **Sí:** una fila por partida. **No:** mejor marca por nombre; sin auth, mezclaría personas.
- **Sí:** `TU MEJOR MARCA` por nombre de sesión. **No:** eliminar la fila.
- **Sí:** cargar en el servidor el ranking de todas las pestañas. Son 8 consultas cacheadas. **No:** consultar al cambiar de pestaña.
- **Sí:** mostrar el error y reintentar. **No:** respaldo en `localStorage`.
- **Sí:** `use cache` con invalidación. **No:** consultar en cada petición.
- **Sí:** SQL en el repo y aplicado por MCP. **No:** cambios sin archivo ni SQL ejecutado a mano.
- **Sí:** la portada solo cambia su lista de juegos. Sus puntuaciones inventadas quedan para otro spec.

## Riesgos

| Riesgo                                                                             | Mitigación                                                                |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Cualquiera puede enviar puntuaciones falsas a la Server Action o usar otro nombre. | Se acepta hasta tener autenticación; se valida juego, nombre y rango.     |
| La clave secreta salta RLS.                                                        | Solo en `lib/supabase/admin.ts`, con `server-only` y sin `NEXT_PUBLIC_`.  |
| Si Supabase no responde, el build falla.                                           | Se acepta. Las variables deben existir también al desplegar.              |
| Si Supabase cae, fallan páginas que antes eran estáticas.                          | La caché cubre fallos cortos y `app/error.tsx` permite reintentar.        |
| `updateTag` vuelve a renderizar la ruta del reproductor con el modal abierto.      | El motor no depende del objeto `game`; hay un criterio de comportamiento. |
| Supabase pausa los proyectos gratuitos sin actividad.                              | Reactivar el proyecto desde el panel.                                     |

## Qué **no** incluye este spec

- Autenticación ni protección contra trampas.
- Puntuaciones de juegos sin motor.
- Datos reales en los bloques de puntuaciones de la portada.
- Realtime ni paginación.
- Panel de administración.

Cada uno, si llega, va en su propio spec.
