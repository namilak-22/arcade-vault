# SPEC 04 — Conexión base con Supabase

> **Status:** Implementado
> **Depends on:** SPEC 03
> **Date:** 2026-12-29
> **Objective:** Conectar la app Next.js con el proyecto remoto de Supabase mediante un cliente de navegador, un cliente de servidor y una ruta de salud que compruebe la conexión.

**Estados válidos:** `Borrador`, `En revisión`, `Aprobado`, `Implementado`, `Obsoleto`.

---

## Contexto

- El proyecto remoto de Supabase ya existe y está conectado por MCP (`.mcp.json`).
- Su base de datos no tiene tablas en `public` ni migraciones.
- La sesión y las puntuaciones siguen simuladas en `localStorage` (`lib/session.ts`, `lib/storage.ts`). Este spec no las toca.
- Antes de escribir código hay que leer las guías que pide `AGENTS.md`. Están en `node_modules/next/dist/docs/app/`:
  - `getting-started/route-handlers.md` y `getting-started/caching.md`.
  - `api-reference/functions/cookies.md` y `api-reference/functions/connection.md`.
  - `guides/environment-variables.md`.
- Antes de usar Supabase hay que leer su guía actual de clientes SSR: <https://supabase.com/docs/guides/auth/server-side/creating-a-client>.

## Scope

**In:**

- Dependencias `@supabase/supabase-js` y `@supabase/ssr`.
- Cliente de navegador en `lib/supabase/client.ts`.
- Cliente de servidor en `lib/supabase/server.ts`.
- Ruta de salud `GET /api/health/supabase`.
- Las dos variables de entorno nuevas en `.env.template`.

**Fuera de alcance (para futuros specs):**

- Autenticación real y cambios en `lib/session.ts`.
- `proxy.ts` para refrescar la sesión. Irá con el spec de autenticación.
- Tablas, RLS y migraciones.
- Puntuaciones reales y cambios en `lib/storage.ts`.
- Clave secreta (`sb_secret_`) y cliente con privilegios de administrador.
- Tipos generados de la base de datos.
- Supabase local con la CLI y Docker.
- Guardar los mensajes de contacto.
- Cambios visuales.

## Data model

Este spec no añade estructuras de datos ni persistencia.

```ts
// lib/supabase/client.ts — para componentes cliente
// Exporta createClient(), basado en createBrowserClient.

// lib/supabase/server.ts — para Server Components, Server Actions y Route Handlers
// Exporta async createClient(), basado en createServerClient y cookies().

// app/api/health/supabase/route.ts
// Exporta GET(). Responde { ok: true } o { ok: false }.
```

Variables de entorno:

| Variable                               | Obligatoria | Valor                                   |
| -------------------------------------- | ----------- | --------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Sí          | URL del proyecto de Supabase.           |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Sí          | Clave publishable (`sb_publishable_…`). |

Las dos son públicas y llegan al navegador. `SUPABASE_PASSWORD` se queda como está y la app no la lee.

## Implementation plan

Cada paso deja la aplicación ejecutable.

1. Instalar `@supabase/supabase-js` y `@supabase/ssr` con versión exacta, como el resto de `package.json`.
2. Añadir a `.env.template` las dos variables, sin valores y con un comentario. Completar `.env.local` con los valores del proyecto.
3. Crear `lib/supabase/client.ts`.
4. Crear `lib/supabase/server.ts`.
5. Crear `app/api/health/supabase/route.ts`. Probar con `curl http://localhost:3000/api/health/supabase`.

## Comportamiento que hay que respetar

**Clientes**

- Cada cliente se crea dentro de `createClient()`. No hay instancias a nivel de módulo.
- Las variables se leen como `process.env.NEXT_PUBLIC_…`, con el nombre escrito completo, para que Next.js las incluya en el navegador.
- El cliente de servidor lee las cookies con `getAll` y las escribe con `setAll`.
- `setAll` va en `try/catch`, porque un Server Component no puede escribir cookies.

**Ruta de salud**

- Llama a `storage.listBuckets()` con el cliente de servidor.
- Si la llamada va bien, responde `200` con `{ ok: true }`. Una lista vacía también es correcta.
- Si falta una variable, Supabase devuelve un error o la llamada lanza una excepción, responde `503` con `{ ok: false }`.
- El detalle del fallo se registra en el servidor y no llega en la respuesta.
- Se evalúa en cada petición. Llama a `await connection()` fuera del `try/catch`.
- No exporta `dynamic`, `revalidate` ni `runtime`, porque `cacheComponents` no los admite.

## Acceptance criteria

**Build**

- [ ] `npm run build` termina sin errores con `.env.local`.
- [ ] `npm run build` termina sin errores sin `.env.local`.
- [ ] `npm run lint` termina sin errores.
- [ ] La salida del build marca `/api/health/supabase` como dinámica.
- [ ] `package.json` lista las dos dependencias con versión exacta.
- [ ] `.env.template` contiene las dos variables sin valores.
- [ ] `git ls-files` no incluye `.env.local`.

**Conexión**

Tras cambiar `.env.local` hay que reiniciar `npm run dev`.

- [ ] Con las variables correctas, `GET /api/health/supabase` responde `200` y `{"ok":true}`.
- [ ] Con una clave inventada, responde `503` y `{"ok":false}`.
- [ ] Sin las variables, responde `503` y `{"ok":false}`.
- [ ] En los dos casos de fallo, la terminal del servidor muestra el motivo.
- [ ] La respuesta de fallo no contiene la URL, la clave ni el mensaje de Supabase.

**Sin regresiones**

- [ ] `/`, `/biblioteca`, `/salon`, `/acceso` y `/acerca` cargan como antes.
- [ ] Iniciar sesión y guardar una puntuación siguen usando `localStorage`.

## Decisions

- **Sí:** solo la conexión base. **No:** login ni puntuaciones; cada uno irá en su spec.
- **Sí:** proyecto remoto. **No:** stack local; evita depender de Docker.
- **Sí:** cliente de navegador y de servidor, para no rehacer la base en los specs siguientes.
- **Sí:** `@supabase/ssr`. **No:** solo `supabase-js`; el login necesitará la sesión en cookies.
- **Sí:** clave publishable. **No:** la clave `anon` heredada.
- **Sí:** `storage.listBuckets()` en la ruta de salud. Usa el cliente de servidor y no necesita tablas.
- **No:** `fetch` a `/auth/v1/health`. No ejercita ningún cliente.
- **No:** una tabla de prueba. Obligaría a introducir migraciones.
- **Sí:** la ruta de salud responde `200` o `503` y solo `{ ok }`, para no exponer detalles del fallo.
- **No:** `proxy.ts` todavía. No hay sesión que refrescar.
- **Sí:** dejar `SUPABASE_PASSWORD` en la plantilla. Sirve para la CLI o la conexión directa a Postgres.

## Riesgos

| Riesgo                                                                    | Mitigación                                          |
| ------------------------------------------------------------------------- | --------------------------------------------------- |
| La comprobación no pasa por la API de datos (`rest/v1`) ni toca `public`. | Se acepta; el primer spec con tablas lo cubrirá.    |
| El cliente de navegador no se ejecuta en ninguna pantalla.                | El build comprueba sus tipos; se probará al usarlo. |
| `@supabase/supabase-js` pide Node 22 o superior.                          | Usar Node 22 o superior también al desplegar.       |
| La ruta de salud es pública y cada petición llama a Supabase.             | Se acepta por ahora; solo devuelve `ok`.            |

## Qué **no** incluye este spec

- Autenticación ni `proxy.ts`.
- Tablas, RLS ni migraciones.
- Puntuaciones reales.
- Clave secreta.
- Cambios visuales.

Cada uno, si llega, va en su propio spec.
