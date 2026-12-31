# SPEC 07 — Mostrar solo los juegos activos

> **Status:** Implementado
> **Depends on:** SPEC 06
> **Date:** 2026-12-30
> **Objective:** Mostrar en la app solo los juegos jugables, marcados con una columna `active` en la tabla `games`.

**Estados válidos:** `Borrador`, `En revisión`, `Aprobado`, `Implementado`, `Obsoleto`.

---

## Contexto

- El catálogo tiene 8 juegos, pero solo `rocas` tiene motor (`lib/engines/registry.ts`).
- Los otros 7 muestran una partida simulada que no guarda puntuación.
- La app lee el catálogo de la vista `game_stats`, a través de `lib/catalog.ts`.
- La portada tiene textos y puntuaciones inventadas sobre juegos que dejarán de verse.
- Antes de escribir código hay que leer las guías que pide `AGENTS.md`.

Este spec cambia estos puntos de specs anteriores, que no se editan:

| Antes                                                  | Desde este spec                            |
| ------------------------------------------------------ | ------------------------------------------ |
| SPEC 06: se muestran los 8 juegos.                     | Se muestran solo los activos.              |
| SPEC 01: los juegos sin motor tienen partida simulada. | La partida simulada desaparece.            |
| SPEC 02 y 06: la portada muestra actividad inventada.  | La sección `ACTIVIDAD EN VIVO` desaparece. |

## Scope

**In:**

- Columna `active` en `games`, activada solo en `rocas`.
- Vista `game_stats` limitada a los juegos activos.
- Migración en `supabase/migrations/`, aplicada por MCP, y tipos regenerados.
- Filtros de la biblioteca según las categorías de los juegos visibles.
- Portada sin datos ni nombres de juegos inventados.
- Quitar la partida simulada y sus estilos.

**Fuera de alcance (para futuros specs):**

- Motores para los otros 7 juegos.
- Borrar juegos o sus puntuaciones.
- Panel para activar o desactivar juegos.
- Actividad y ranking reales en la portada.
- Página 404 con el diseño de la app.

## Data model

```sql
alter table public.games
  add column active boolean not null default false;

update public.games set active = true where id = 'rocas';

-- game_stats se recrea con las mismas columnas,
-- security_invoker = true y "where g.active".
```

- Un juego nuevo queda oculto hasta que se active.
- Los permisos y las políticas RLS no cambian.
- El tipo `Game` no cambia.

## Implementation plan

Cada paso deja la aplicación ejecutable.

1. Crear en `supabase/migrations/` el SQL de la columna, la activación de `rocas` y la vista. Aplicarlo por MCP.
2. Regenerar `lib/supabase/database.types.ts`.
3. Calcular los filtros de `components/library.tsx` a partir de los juegos recibidos.
4. Actualizar `components/home.tsx`: cifra de juegos real, texto sin nombres de juegos, sin la sección `ACTIVIDAD EN VIVO` y secciones renumeradas.
5. Hacer que `/juegos/[id]/jugar` responda 404 si el juego no tiene motor.
6. Quitar la partida simulada de `components/game-player.tsx` y los estilos `.game-arena`.

Los cambios visuales de los pasos 3 y 4 se diseñan con `/frontend-design`.

## Comportamiento que hay que respetar

- Inicio, biblioteca y salón muestran solo los juegos activos, por `sort_order`.
- El detalle y el reproductor de un juego inactivo muestran la página 404.
- La biblioteca muestra `TODOS` y solo las categorías con juegos.
- La portada cuenta los juegos activos y usa el singular si hay uno.
- Activar o desactivar un juego en la base se ve en pocos minutos, sin desplegar.
- Solo se activan juegos que tengan motor.
- Siempre debe haber al menos un juego activo.
- Las puntuaciones de un juego inactivo se conservan.

## Acceptance criteria

- [x] `npm run build` y `npm run lint` terminan sin errores.
- [x] La consola no muestra errores en `/`, `/biblioteca`, `/salon`, `/juegos/rocas` y `/juegos/rocas/jugar`.
- [x] `games` tiene 8 filas y solo `rocas` tiene `active = true`.
- [x] Los asesores de seguridad de Supabase no reportan problemas sobre las tablas ni la vista.
- [x] Inicio, biblioteca y salón muestran solo ROCAS.
- [x] La biblioteca muestra los filtros `TODOS` y `SHOOTER`, y la búsqueda funciona.
- [x] `/juegos/caida` y `/juegos/caida/jugar` muestran la página 404.
- [x] La portada muestra `1` juego y no menciona juegos ocultos ni puntuaciones inventadas.
- [x] Con un solo juego, las tarjetas de inicio y biblioteca se ven bien en escritorio y móvil.
- [x] Guardar una puntuación en ROCAS sigue funcionando.
- [x] Al activar otro juego en la base aparece en la app, y al desactivarlo desaparece.

## Decisions

- **Sí:** columna `active`. **No:** borrar los 7 juegos ni crear otra tabla.
- **Sí:** filtrar en la vista, que es la única lectura del catálogo. **No:** filtrar en cada pantalla.
- **Sí:** quitar la partida simulada. **No:** conservar código que no se puede alcanzar.
- **Sí:** quitar `ACTIVIDAD EN VIVO`. **No:** mantener datos inventados.

## Riesgos

| Riesgo                                          | Mitigación                                           |
| ----------------------------------------------- | ---------------------------------------------------- |
| Sin juegos activos, el build y el salón fallan. | Mantener siempre al menos uno activo.                |
| Activar un juego sin motor deja `JUGAR` en 404. | Activar un juego solo después de registrar su motor. |
| La prueba de activar juegos modifica la base.   | Dejar solo `rocas` activo al terminar.               |

## Qué **no** incluye este spec

- Juegos nuevos ni motores.
- Panel de administración.
- Datos reales de actividad en la portada.

Cada uno, si llega, va en su propio spec.
