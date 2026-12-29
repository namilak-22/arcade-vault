# SPEC 02 — Pantalla de inicio

> **Status:** Implementado
> **Depends on:** SPEC 01
> **Date:** 2026-12-28
> **Objective:** Portar a Next.js la landing del prototipo como pantalla de inicio en `/` y mover la Biblioteca a `/biblioteca`.

**Estados válidos:** `Borrador`, `En revisión`, `Aprobado`, `Implementado`, `Obsoleto`.

---

## Contexto

- El prototipo de la landing está en `references/templates/home-about/`. Las fuentes son `home.jsx`, `nav.jsx` y `styles.css`.
- `arcade-vault-standalone.html` es el mismo prototipo empaquetado. Sirve como referencia visual.
- La carpeta `home-about/` no está en git al escribir este spec.
- Hoy `/` muestra la Biblioteca (`components/library.tsx`).
- Antes de crear rutas hay que leer las guías de `node_modules/next/dist/docs/` que pide `AGENTS.md`.

Este spec cambia cuatro puntos del SPEC 01, que no se edita:

| SPEC 01 | Desde este spec |
| --- | --- |
| La Biblioteca está en `/`. | Está en `/biblioteca`. |
| "Biblioteca" está activa en `/` y `/juegos/*`. | Activa en `/biblioteca` y `/juegos/*`. |
| Tras acceder se va a `/`. | Se va a `/biblioteca`. |
| `/` carga la Biblioteca. | `/` carga Inicio. |

## Scope

**In:**

- Landing en `/`: hero con siluetas flotantes, "¿Por qué Arcade Vault?", juegos disponibles, cifras, actividad en vivo, precios con preguntas frecuentes y llamada final.
- Animación de aparición de las secciones al hacer scroll.
- Ruta `/biblioteca` con la Biblioteca actual, sin cambios visuales.
- Enlace "Inicio" en la barra y en el panel móvil.
- Actualizar los enlaces y redirecciones que apuntaban a la Biblioteca.
- Estilos de Inicio, actividad y precios en `app/globals.css`.
- Réplica exacta de textos, datos y comportamiento del prototipo.

**Fuera de alcance (para futuros specs):**

- Pantalla "Acerca de" (`/acerca`), su formulario de contacto y su enlace en el menú.
- El envío real del formulario de contacto.
- El gamepad en pantalla que trae `home-about/styles.css`.
- Datos reales de actividad, ranking o cifras.
- Mejoras de accesibilidad o rediseño respecto al prototipo.

## Data model

Este spec no añade estructuras de datos ni persistencia.

- Las tarjetas pequeñas usan `GAMES.slice(0, 6)` de `lib/games.ts`.
- Ventajas, cifras, últimas puntuaciones y top de jugadores son arrays constantes en `components/home.tsx`, copiados de `home.jsx`.
- No se derivan de `lib/scores.ts`.

## Implementation plan

Cada paso deja la aplicación ejecutable.

1. Crear `app/biblioteca/page.tsx` que renderice `<Library />`. `/` sigue igual de momento.
2. Apuntar a `/biblioteca` los destinos de la Biblioteca:
   - `components/nav.tsx`: los dos enlaces "Biblioteca" (barra y panel) y la regla de enlace activo.
   - `components/hall-of-fame.tsx`: "VOLVER A LA BIBLIOTECA".
   - `components/game-player.tsx`: "VOLVER AL VAULT".
   - `components/detail-actions.tsx`: "VOLVER AL VAULT".
   - `components/auth-form.tsx`: la redirección tras enviar y la de invitado.
3. Añadir a `@layer components` de `app/globals.css` los bloques `HOME PAGE`, `ACTIVITY` y `PRICING` de `home-about/styles.css`. Renombrar `bounce` a `av-bounce`, como ya se hizo con `av-pulse`, para no chocar con la animación `bounce` de Tailwind.
4. Crear `components/home-icons.tsx` con las siluetas flotantes y los iconos de las ventajas.
5. Crear `components/home.tsx` con el hero y sus botones. Usarlo en `app/page.tsx` en lugar de `<Library />`.
6. Añadir "Inicio" a la barra y al panel en `components/nav.tsx`. El logo sigue yendo a `/`.
7. Añadir la animación de aparición con un `IntersectionObserver` (`threshold: 0.12`) limitado al contenedor de Inicio.
8. Añadir a `components/home.tsx` las ventajas y las tarjetas pequeñas de juegos.
9. Añadir las cifras y la actividad en vivo.
10. Añadir los precios, las preguntas frecuentes y la llamada final.

## Comportamiento que hay que respetar

**Destinos**

| Elemento | Destino |
| --- | --- |
| Logo e "Inicio" | `/` |
| `EXPLORAR JUEGOS`, `VER TODOS LOS JUEGOS`, `INSERTAR MONEDA` | `/biblioteca` |
| `CREAR CUENTA`, `EMPEZAR GRATIS` | `/acceso` |
| `VER SALÓN` | `/salon` |
| Tarjeta pequeña | `/juegos/[id]` |

- Los enlaces de la barra y del panel son `<Link>`.
- Botones y tarjetas pequeñas navegan con `router.push`, como en el SPEC 01.
- "Inicio" está activo solo en `/`.
- El menú queda: Inicio, Biblioteca, Salón de la Fama. El panel móvil mantiene además Iniciar Sesión o Cuenta.

**Contenido**

- Los textos, incluidos los de las cifras y los precios, son los de `home.jsx`.
- Los números usan `toLocaleString("es-ES")`.
- La landing es igual con y sin sesión.

**Animaciones**

- Cada sección con la clase `reveal` aparece una vez, al entrar en pantalla.
- El observador busca las secciones dentro del contenedor de Inicio, no en todo `document`. Con `cacheComponents` las rutas ocultas siguen montadas.
- Los textos `// 01` a `// 04` se escriben como cadenas en JSX para que ESLint no los tome por comentarios.
- Las comillas de `"premium"` en las preguntas frecuentes se escapan en JSX para que el lint pase.

## Acceptance criteria

**Build**

- [ ] `npm run build` termina sin errores.
- [ ] `npm run lint` termina sin errores.
- [ ] La consola no muestra errores ni avisos de hidratación al recargar `/` y `/biblioteca`.

**Rutas y navegación**

- [ ] `/` carga la landing al abrir la URL directamente.
- [ ] `/biblioteca` carga 8 tarjetas al abrir la URL directamente.
- [ ] En `/biblioteca` el filtro `PUZZLE` deja solo `CAÍDA`.
- [ ] La barra y el panel móvil muestran "Inicio" y no muestran "Acerca de".
- [ ] "Inicio" está activo en `/` y en ninguna otra ruta.
- [ ] "Biblioteca" está activa en `/biblioteca` y `/juegos/caida`.
- [ ] El logo lleva a `/`.
- [ ] Iniciar sesión, registrarse y jugar como invitado llevan a `/biblioteca`.
- [ ] "VOLVER AL VAULT" del detalle y del fin de juego lleva a `/biblioteca`.
- [ ] "VOLVER A LA BIBLIOTECA" del salón lleva a `/biblioteca`.

**Landing**

- [ ] Los botones y tarjetas llevan a los destinos de la tabla anterior.
- [ ] A 1280 px se muestran 6 tarjetas pequeñas, 4 ventajas, 3 cifras, 7 últimas puntuaciones, 5 jugadores del top y 3 preguntas frecuentes.
- [ ] Al bajar hasta el final, todas las secciones quedan visibles.
- [ ] Ir a `/biblioteca` y volver a `/` no deja ninguna sección invisible.

**Fidelidad**

- [ ] La landing coincide visualmente con el prototipo a 1280 px y a 390 px de ancho.

Para comparar, abrir `references/templates/home-about/arcade-vault-standalone.html` en el navegador y pulsar "Inicio". El menú del prototipo incluye "Acerca de"; esa diferencia es esperada.

## Decisions

- **Sí:** solo Inicio. **No:** incluir "Acerca de"; irá en su propio spec.
- **Sí:** landing en `/` y Biblioteca en `/biblioteca`, como el prototipo. **No:** la landing en `/inicio`.
- **Sí:** omitir el enlace "Acerca de" hasta que exista la pantalla. **No:** una página provisional.
- **Sí:** cuando llegue "Acerca de", usará `/acerca` y un formulario simulado. Quedó acordado al definir este spec.
- **Sí:** tras acceder se va a `/biblioteca`, para seguir llegando a los juegos.
- **Sí:** datos de actividad fijos. **No:** derivarlos de `lib/`.
- **Sí:** "12+ JUEGOS" aunque el catálogo tiene 8. Es texto del prototipo.
- **Sí:** `CREAR CUENTA` y `EMPEZAR GRATIS` abren `/acceso` en la pestaña de inicio de sesión, como el prototipo.
- **Sí:** el guion del hero no parpadea. En el prototipo, `.blink` solo tiene efecto dentro de `.av-hero`.
- **Sí:** nombres `app/biblioteca/page.tsx`, `components/home.tsx` y `components/home-icons.tsx`, según la convención del SPEC 01.
- **No:** el CSS del gamepad. Ninguna pantalla de este spec lo usa.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Las secciones `reveal` empiezan invisibles y se quedan así si el observador no corre. | Observador en un efecto del componente y criterios que comprueban la visibilidad al volver a `/`. |
| Las clases nuevas chocan con las existentes o con Tailwind. | Copiar solo los tres bloques, renombrar `bounce` y comparar con el prototipo. |

## Qué **no** incluye este spec

- Pantalla "Acerca de" ni formulario de contacto.
- Gamepad en pantalla.
- Datos reales.
- Rediseño o mejoras sobre el prototipo.

Cada uno, si llega, va en su propio spec.
