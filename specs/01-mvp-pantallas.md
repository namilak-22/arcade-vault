# SPEC 01 — MVP visual de Arcade Vault

> **Status:** Implementado
> **Depends on:** Ninguno
> **Date:** 2026-12-28
> **Objective:** Portar a Next.js todas las pantallas del prototipo de `references/templates/` como MVP visual, sin juegos reales ni backend.

**Estados válidos:** `Borrador`, `En revisión`, `Aprobado`, `Implementado`, `Obsoleto`.

---

## Contexto

- El prototipo está en `references/templates/`. `CLAUDE.md` lo ubica en `resources/templates/`, y esa ruta no existe.
- El tema, las clases CSS y las fuentes ya están portados en `app/globals.css` y `app/layout.tsx`.
- `app/page.tsx` sigue siendo el scaffold de `create-next-app`.
- Antes de crear rutas hay que leer las guías de `node_modules/next/dist/docs/` que pide `AGENTS.md`.

## Scope

**In:**

- Barra de navegación, panel móvil y pie de página.
- Biblioteca (`/`) con buscador, filtros por categoría y tarjetas con efecto de inclinación.
- Detalle del juego (`/juegos/[id]`) con tabla de puntuaciones falsas.
- Reproductor (`/juegos/[id]/jugar`) con simulación, pausa, fin de juego y guardado de puntuación.
- Acceso (`/acceso`) con pestañas de inicio de sesión y registro, e invitado.
- Salón de la fama (`/salon`) con pestañas por juego, podio y tabla.
- Sesión simulada y puntuaciones en `localStorage`.
- Excluir `references/**` de ESLint.
- Réplica exacta de textos, datos y comportamiento del prototipo.

**Fuera de alcance (para futuros specs):**

- Juegos reales.
- Autenticación real, incluidos Google y GitHub.
- Backend, base de datos y puntuaciones reales.
- Mostrar las puntuaciones guardadas en alguna pantalla.
- Créditos funcionales.
- Mejoras de accesibilidad o rediseño respecto al prototipo.
- Configurar un test runner.

## Data model

```ts
// lib/games.ts — contenido copiado sin cambios de references/templates/data.jsx
type Category = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";

type Game = {
  id: string;
  title: string;
  short: string;
  long: string;
  cat: Category;
  cover: string; // clase CSS, p. ej. "cover-bricks"
  color: "cyan" | "magenta" | "yellow" | "green";
  best: number;
  plays: string;
};
// Exporta GAMES (8 juegos) y CATS (incluye "TODOS").

// lib/scores.ts
type ScoreRow = { rank: number; name: string; score: number; date: string };
// Exporta seededScores(seed: number, count = 12): ScoreRow[], con el mismo algoritmo y PLAYERS.

// lib/session.ts
type User = { name: string };
// Clave localStorage "av_user". Exporta useUser(), signIn(user) y signOut().

// lib/storage.ts
type SavedScore = { game: string; score: number; name: string; at: number };
// Clave localStorage "av_scores" (array). Exporta saveScore(entry: Omit<SavedScore, "at">).
```

Convenciones:

- `useUser()` usa `useSyncExternalStore`. El snapshot del servidor es `null`.
- El snapshot del cliente devuelve la misma referencia mientras no cambie el texto guardado.
- `signIn` y `signOut` notifican a los suscriptores, así la barra se actualiza sin recargar.
- Todo acceso a `localStorage` va en `try/catch`.

## Implementation plan

Cada paso deja la aplicación ejecutable. Los componentes reutilizan las clases de `app/globals.css`.

1. Añadir `references/**` a `globalIgnores` en `eslint.config.mjs`.
2. Crear `lib/games.ts` y `lib/scores.ts`.
3. Crear `lib/session.ts` y `lib/storage.ts`.
4. Crear `components/nav.tsx` con barra y panel móvil. Montarlo en `app/layout.tsx` dentro de `<Suspense>`.
5. En `app/layout.tsx`, envolver `children` en `<main className="av-main">` y añadir el pie de página.
6. Crear `components/game-card.tsx` con la tarjeta y su inclinación.
7. Crear `components/library.tsx` (hero, buscador, filtros, rejilla, estado vacío) y usarlo en `app/page.tsx`.
8. Crear `app/juegos/[id]/page.tsx` con `generateStaticParams`, `notFound()` y la columna de información.
9. Añadir la tabla de mejores puntuaciones al detalle.
10. Crear `components/game-player.tsx` con HUD y pantalla CRT estática, y su ruta `app/juegos/[id]/jugar/page.tsx`.
11. Añadir al reproductor el temporizador, los niveles, la pausa y SALIR.
12. Añadir el modal de fin de juego, el guardado y el reinicio al ocultar la ruta.
13. Crear `components/auth-form.tsx` y `app/acceso/page.tsx`.
14. Crear `components/hall-of-fame.tsx` con pestañas y podio, y `app/salon/page.tsx`.
15. Añadir al salón la tabla y la fila del usuario.

## Comportamiento que hay que respetar

**Navegación**

- Los enlaces de la barra y del panel son `<Link>`, que renderiza el mismo `<a>` del prototipo.
- El logo sigue siendo un `div`. Tarjetas y botones siguen siendo `div` y `button`. Todos navegan con `router.push`.
- "Biblioteca" está activa en `/` y en cualquier ruta bajo `/juegos/`.
- El panel móvil se cierra al pulsar un enlace o el fondo.

**Datos y textos fijos**

- Detalle: `seededScores(id.length * 17 + 3, 10)`.
- Salón: `seededScores(tab.length * 23 + 7, 12)`.
- Fila del usuario: rango `8 + (tab.length % 4)`, puntuación `rows[5].score - 2400`, fecha `11/05/2026`.
- Números con `toLocaleString("es-ES")`.
- `CRÉDITOS · 03` y `v2.6.0` son texto fijo.

**Reproductor**

- Cada 220 ms la puntuación sube entre 10 y 99.
- El nivel sube cuando `score % 2500 < 100`, igual que en el prototipo.
- Las vidas se quedan en 3.
- El nombre es el del usuario, o `INVITADO`, hasta que se edite en el modal. Admite 10 caracteres en mayúsculas.

**Sesión**

- Cualquier envío del formulario inicia sesión y lleva a `/`.
- El nombre es el usuario en mayúsculas, máximo 10 caracteres, o `PLAYER1` si está vacío.
- "Jugar como invitado" cierra la sesión y lleva a `/`.
- Pulsar el nombre en la barra cierra la sesión.

**Estado entre rutas**

Con `cacheComponents`, las rutas ocultas conservan su estado dentro de `<Activity>`.

- El reproductor se reinicia al ocultarse, con un cleanup de `useLayoutEffect`.
- El formulario de acceso se vacía y vuelve a "Iniciar sesión" del mismo modo.
- La búsqueda, la categoría y la pestaña del salón se conservan.

## Acceptance criteria

**Build**

- [ ] `npm run build` termina sin errores.
- [ ] `npm run lint` termina sin errores.
- [ ] La consola no muestra errores ni avisos de hidratación al recargar cada ruta con y sin sesión.

**Navegación y biblioteca**

- [ ] `/`, `/juegos/caida`, `/juegos/caida/jugar`, `/acceso` y `/salon` cargan al abrir la URL directamente.
- [ ] `/juegos/no-existe` y `/juegos/no-existe/jugar` muestran la página 404.
- [ ] La biblioteca muestra 8 tarjetas.
- [ ] El filtro `PUZZLE` deja solo `CAÍDA`.
- [ ] Buscar `zzz` muestra `NO HAY RESULTADOS`.
- [ ] Por debajo del breakpoint móvil aparece el botón `≡`, que abre el panel.

**Detalle y reproductor**

- [ ] El detalle muestra 10 puntuaciones, idénticas tras recargar.
- [ ] La puntuación del reproductor sube sola.
- [ ] `PAUSA` la detiene y `REANUDAR` la continúa.
- [ ] `FIN` abre el modal con la puntuación final.
- [ ] Guardar añade una entrada a `av_scores` y muestra `PUNTUACIÓN GUARDADA_`.
- [ ] `JUGAR DE NUEVO` reinicia la puntuación y cierra el modal.
- [ ] Salir y volver a entrar al reproductor empieza de cero, sin modal.

**Sesión y salón**

- [ ] Entrar con `px_kai` muestra `PX_KAI ▾` en la barra, también tras recargar.
- [ ] Pulsar `PX_KAI ▾` vuelve a mostrar `Iniciar Sesión`.
- [ ] Volver a `/acceso` después de entrar muestra los campos vacíos.
- [ ] El salón muestra podio y 12 filas, y cambian al elegir otro juego.
- [ ] Con sesión aparece la fila `TU MEJOR MARCA`; sin sesión no.

**Fidelidad**

- [ ] Cada pantalla coincide visualmente con el prototipo a 1280 px y a 390 px de ancho.

Para comparar, servir el prototipo con `python3 -m http.server 8080 -d references/templates` y abrir `http://localhost:8080/Arcade%20Vault.html`.

## Decisions

- **Sí:** un solo spec. El tema ya está portado y todo el trabajo es de interfaz.
- **Sí:** rutas reales del App Router en español. **No:** el estado en el hash del prototipo.
- **Sí:** simulación del reproductor. **No:** pantalla estática.
- **Sí:** sesión simulada con `localStorage`. Sobrevive al recargar.
- **Sí:** reutilizar las clases CSS. **No:** reescribir en utilidades de Tailwind.
- **Sí:** `components/` y `lib/` en la raíz.
- **Sí:** réplica exacta. **No:** mejoras de accesibilidad en este spec.
- **Sí:** reiniciar reproductor y acceso al salir, porque el prototipo los monta de nuevo.
- **No:** reiniciar búsqueda, categoría y pestaña del salón. Conservarlas es el comportamiento de Next.js y no estorba.
- **Sí:** 404 para un juego inexistente. El prototipo deja la pantalla vacía o falla.
- **Sí:** `generateStaticParams`, porque el catálogo es fijo.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El servidor no conoce la sesión y el nombre aparece un instante después de cargar. | Se acepta en el MVP; `useSyncExternalStore` evita el error de hidratación. |
| `usePathname` suspende en rutas con un `id` no prerenderizado y rompe el build o el render. | La barra va dentro de `<Suspense>`. |
| `localStorage` no está disponible. | `try/catch`; la app funciona sin persistir. |

## Qué **no** incluye este spec

- Juegos reales.
- Autenticación real.
- Backend ni puntuaciones reales.
- Créditos funcionales.
- Rediseño o mejoras sobre el prototipo.

Cada uno, si llega, va en su propio spec.
