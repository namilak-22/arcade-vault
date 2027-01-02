## Arcade Vault

Es una plataforma para jugar online y competir por la mayor cantidad de puntos.

Hecha con Next.js 16, React 19, Tailwind CSS 4, Supabase y Resend.

## Funcionalidades

| Pantalla         | Ruta                 | Qué hace                                                    |
| ---------------- | -------------------- | ----------------------------------------------------------- |
| Inicio           | `/`                  | Presentación, juegos disponibles y precios.                 |
| Biblioteca       | `/biblioteca`        | Catálogo con búsqueda por nombre y filtro por categoría.    |
| Detalle          | `/juegos/[id]`       | Descripción, partidas, mejor puntuación y top 10 del juego. |
| Reproductor      | `/juegos/[id]/jugar` | Partida, pausa y guardado de la puntuación.                 |
| Salón de la Fama | `/salon`             | Podio, top 12 por juego y `TU MEJOR MARCA`.                 |
| Acerca de        | `/acerca`            | Información y formulario de contacto, enviado con Resend.   |
| Acceso           | `/acceso`            | Inicio de sesión simulado y modo invitado.                  |

### Juegos

La lista de juegos implementados y pendientes, con su motor y su spec, está en [references/juegos.md](references/juegos.md).

Solo aparecen los juegos marcados como activos en la base de datos. Hoy tienen motor **ROCAS**, **CAÍDA**, **BLOQUE BUSTER** y **SERPENTINA**.

Los cuatro se juegan con teclado en la computadora o con el dedo en el celular. BLOQUE BUSTER admite además el ratón. Con teclado, `P` pausa y reanuda; en el celular, el botón `PAUSA`.

#### En el celular

Se juega en vertical: la barra arriba, el juego en medio y el mando debajo. El mando es igual en todos los juegos: cruceta, botones `A` y `B`, y en el pie las skins del juego. Lo que un juego no usa se ve apagado.

| Juego         | Cruceta                                                              | `A`                       | `B`                                        |
| ------------- | -------------------------------------------------------------------- | ------------------------- | ------------------------------------------ |
| ROCAS         | `◀` `▶` giran y `▲` acelera; en diagonal, las dos cosas              | Dispara un tiro por toque | Detona la Bomba Nova                       |
| CAÍDA         | `◀` `▶` mueven (en el selector, eligen nivel) y `▼` baja; se repiten | Rota                      | Caída instantánea; en el selector, empieza |
| BLOQUE BUSTER | `◀` `▶` mueven la paleta                                             | Saca y continúa de nivel  | —                                          |
| SERPENTINA    | Las 4 direcciones                                                    | —                         | —                                          |

- En horizontal aparece `GIRA EL TELÉFONO` y la partida se pausa.
- El celular vibra al perder una vida y al terminar la partida, si el navegador lo permite. En iPhone no vibra.
- El botón de pantalla completa aparece en la barra si el navegador lo permite. En iPhone no aparece.

#### ROCAS

| Tecla     | Acción                |
| --------- | --------------------- |
| `←` `→`   | Girar                 |
| `↑`       | Acelerar              |
| `Espacio` | Disparar              |
| `B`       | Detonar la Bomba Nova |

El botón `SKIN` de la barra del reproductor (en el celular, el pie del mando) cambia entre Clásico (por defecto), Neon, Retro y Vectorial, también durante la partida y en pausa. La elección se guarda en el navegador.

#### CAÍDA

Un juego de piezas que caen, con power-ups (Bomba, Rayo, Tinte, Gravedad y Congelar) y comodín. Antes de cada partida se elige el nivel inicial, del 1 al 10. Los puntos se multiplican por el nivel.

| Tecla     | En el selector   | En la partida            |
| --------- | ---------------- | ------------------------ |
| `←` `→`   | Cambiar el nivel | Mover la pieza           |
| `↑` o `X` |                  | Rotar en sentido horario |
| `↓`       |                  | Bajar una fila           |
| `Espacio` | Empezar          | Caída instantánea        |
| `Enter`   | Empezar          |                          |

El botón `SKIN` de la barra del reproductor (en el celular, el pie del mando) cambia entre Clásico (por defecto), Neon, Retro, Pastel y Pixel art, también durante la partida. La elección se guarda en el navegador.

#### BLOQUE BUSTER

Rebota la pelota para romper los muros de 5 niveles. Los bloques grises aguantan dos golpes. Se empieza con 3 vidas, cada nivel completado del 1 al 4 da una más (máximo 5) y el juego suena.

| Tecla o gesto    | Acción                               |
| ---------------- | ------------------------------------ |
| `←` `→`, `A` `D` | Mover la paleta                      |
| Mover el ratón   | La paleta sigue al cursor            |
| `Espacio`, clic  | Sacar y continuar al siguiente nivel |

El botón `SKIN` de la barra del reproductor (en el celular, el pie del mando) cambia entre Clásico (por defecto), Neon, Retro y Pixel art, también durante la partida y en pausa. La elección se guarda en el navegador.

Sprites de Petraheim, en la skin Pixel art.

#### SERPENTINA

Come frutas para crecer sin chocar con las paredes ni contigo. Cada fruta vale 10 puntos y cada 5 frutas sube un nivel, que aumenta la velocidad hasta el nivel 10. No hay vidas. La partida empieza con la primera dirección: arriba, abajo o derecha.

| Tecla     | Acción            |
| --------- | ----------------- |
| `↑` o `W` | Ir hacia arriba   |
| `↓` o `S` | Ir hacia abajo    |
| `←` o `A` | Ir a la izquierda |
| `→` o `D` | Ir a la derecha   |

El botón `SKIN` de la barra del reproductor (en el celular, el pie del mando) cambia entre Clásico (por defecto), Neon y Retro, también durante la partida y en pausa. La elección se guarda en el navegador.

Sprites de frutas: Google Snake, vía The Spriters Resource.

### Limitaciones actuales

- El login es simulado: cualquier usuario y contraseña entran. La sesión se guarda en `localStorage`. Los botones de Google y GitHub no hacen nada.
- No hay protección contra trampas. Cualquiera puede enviar una puntuación falsa o usar el nombre de otro.

## Puesta en marcha

### Requisitos

- Node.js 22 o superior (lo pide `@supabase/supabase-js`).
- Un proyecto de [Supabase](https://supabase.com).
- Una cuenta de [Resend](https://resend.com), solo para el formulario de contacto.

### 1. Instalar dependencias

```bash
npm install
```

### 2. Preparar Supabase

Crea un proyecto en Supabase y aplica las migraciones de `supabase/migrations/`. Elige una de estas dos formas.

**A. Desde el panel:** abre **SQL Editor** y ejecuta cada archivo completo, en este orden:

1. `20261230174859_catalogo_y_leaderboard.sql`
2. `20261230180543_juegos_iniciales.sql`
3. `20261230220727_juegos_activos.sql`
4. `20261231170200_activar_caida.sql`
5. `20261231201723_activar_bloque_buster.sql`
6. `20261231230509_activar_serpentina.sql`

**B. Con la CLI:** `TU_PROJECT_REF` es el identificador que aparece en la URL del proyecto. La CLI puede pedir la contraseña de la base de datos.

```bash
npx supabase init
npx supabase login
npx supabase link --project-ref TU_PROJECT_REF
npx supabase db push --linked
```

Las migraciones crean:

| Objeto             | Contenido                                                            |
| ------------------ | -------------------------------------------------------------------- |
| Tabla `games`      | Catálogo de 8 juegos. La columna `active` decide cuáles se muestran. |
| Tabla `scores`     | Puntuaciones: juego, nombre (1 a 10 caracteres), puntos y fecha.     |
| Vista `game_stats` | Juegos activos con su mejor puntuación y partidas guardadas.         |
| Políticas RLS      | Lectura pública. Solo la clave secreta puede escribir.               |

La app lee y escribe con la Data API: déjala activada (**Integrations > Data API**), con el esquema `public` expuesto. No hace falta configurar Auth, Storage ni Edge Functions.

El archivo `.mcp.json` apunta al proyecto de Supabase del autor. Si usas el MCP de Supabase, cambia `project_ref` por el tuyo.

### 3. Variables de entorno

```bash
cp .env.template .env.local
```

| Variable                               | Obligatoria   | Dónde se obtiene                                                                            |
| -------------------------------------- | ------------- | ------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Sí            | Supabase: URL del proyecto.                                                                 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Sí            | Supabase: **Project Settings > API Keys**, clave `sb_publishable_…`.                        |
| `SUPABASE_SECRET_KEY`                  | Sí            | En la misma pantalla, clave `sb_secret_…`.                                                  |
| `SUPABASE_PASSWORD`                    | No            | Contraseña de la base. La app no la lee; sirve para la CLI.                                 |
| `RESEND_API_KEY`                       | Para contacto | [Claves de API de Resend](https://resend.com/api-keys).                                     |
| `CONTACT_TO_EMAIL`                     | Para contacto | Destino de los mensajes. Sin dominio verificado, debe ser el correo de tu cuenta de Resend. |
| `CONTACT_FROM_EMAIL`                   | No            | Remitente. Por defecto `onboarding@resend.dev`.                                             |

`SUPABASE_SECRET_KEY` salta las políticas RLS. No la subas al repositorio ni le pongas el prefijo `NEXT_PUBLIC_`.

### 4. Arrancar

```bash
npm run dev
```

Abre <http://localhost:3000>. Para comprobar la conexión con Supabase:

```bash
curl http://localhost:3000/api/health/supabase
# {"ok":true}
```

Esta ruta comprueba la URL y la clave publishable. No comprueba las tablas ni la clave secreta. Para eso, abre la biblioteca y guarda una puntuación en ROCAS.

### Probar en el celular

Con el celular en la misma red wifi:

1. Pon la IP de tu computadora en `allowedDevOrigins`, en `next.config.ts`.
2. Reinicia `npm run dev`.
3. Abre `http://TU_IP:3000` en el celular.

### Problemas comunes

| Síntoma                                               | Causa y solución                                                                                    |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `supabaseUrl is required` o `supabaseKey is required` | Falta una variable de Supabase en `.env.local`.                                                     |
| `No se pudo leer el catálogo`                         | Faltan las migraciones, la Data API está desactivada o la URL o la clave no son correctas.          |
| `npm run build` falla                                 | El build lee el catálogo, así que necesita las variables y acceso a Supabase. También al desplegar. |
| La puntuación no se guarda                            | Revisa `SUPABASE_SECRET_KEY`. La terminal del servidor muestra el motivo.                           |
| Supabase deja de responder                            | Los proyectos gratuitos se pausan sin actividad. Reactívalo desde el panel.                         |
| Los cambios de `.env.local` no se aplican             | Reinicia `npm run dev`.                                                                             |

### Activar un juego nuevo

1. Registra su motor en `lib/engines/registry.ts`, con sus controles táctiles (`touch`).
2. Ponlo como activo en la base: `update public.games set active = true where id = 'ID_DEL_JUEGO';`

Debe haber siempre al menos un juego activo.

Si todavía no sabes qué juego añadir, usa el [agente `game-planner`](#agente-game-planner).

Para diseñar el juego desde cero o portarlo de `references/started-games/`, usa la skill del proyecto. Escribe el spec y no toca código:

```text
/nuevo-juego 02-tetris
/spec-impl NN-juego-caida
```

Entre los dos comandos, revisa el spec y cambia su estado a `Aprobado`.

## Commands

```bash
npm run dev     # dev server at http://localhost:3000
npm run build   # production build
npm run start   # serve the production build
npm run lint    # ESLint over the whole repo, except references/
```

## Usa Spec Driven Design

Basado en /spec y /spec-impl. Los specs están en `specs/`.

Siguiendo las buenas practicas recomendadas aquí:
https://github.com/Klerith/fernando-skills

## Agente game-planner

Subagente de Claude Code que decide qué juego conviene añadir a la plataforma y recuerda lo que ya sugirió. Está en `.claude/agents/game-planner.md`.

### Cómo usarlo

Abre Claude Code en la raíz del proyecto y pídelo por su nombre:

```text
Usa el subagente game-planner: ¿qué juego agregamos?
```

Puedes ponerle condiciones:

```text
Usa el subagente game-planner: quiero un puzzle que no necesite assets
```

Evalúa los juegos pendientes del catálogo, ideas propias y lo que encuentra en internet. Responde con:

- Un juego elegido: por qué encaja, cómo se puntúa, cuándo termina, esfuerzo y riesgos.
- Dos alternativas y por qué no ganaron.
- Las dudas que necesita que resuelvas.
- La línea lista para `/nuevo-juego`.

### Aceptar o rechazar

Dile qué decidiste, con el motivo si rechazas:

```text
Dile a game-planner que rechazo esa sugerencia porque no quiero otro shooter
```

Un juego rechazado no vuelve a proponerse, salvo que lo pidas. Las preferencias que expreses se aplican también en las siguientes consultas.

### Memoria

El historial está en `.claude/agent-memory/game-planner/`: `MEMORY.md` es el índice y cada juego elegido tiene su archivo. La carpeta se crea en el primer uso. Inclúyela en tus commits para conservarla.

### Después

El agente no escribe specs ni código. Con el juego aceptado:

1. `/nuevo-juego <línea que entregó el agente>`
2. Revisa el spec y cambia su estado a `Aprobado`.
3. `/spec-impl NN-juego-<id>`

## Agente game-jam

Subagente de Claude Code que, a partir de un tema, diseña un juego y escribe al menos dos specs alternativos para que los revises. Decide solo, sin preguntar. Está en `.claude/agents/game-jam.md`.

```text
Usa el subagente game-jam: fondo del mar
```

Los specs quedan en `specs/game-jam/<id>/`, en estado `Borrador`, y cada uno es una variante completa del mismo juego. Después:

1. Revísalos y elige uno.
2. Cambia su estado a `Aprobado` y el de los demás a `Obsoleto`.
3. Ejecuta `/spec-impl game-jam/<id>/<archivo sin .md>`.

Usa siempre la ruta: con solo el número, `/spec-impl` encontraría un spec de `specs/`.

## Agente skin-designer

Subagente de Claude Code que revisa que cada juego tenga las skins **Clásico** (por defecto), **Neon** y **Retro**, elegibles con el botón `SKIN` de la barra o en el pie del mando, y añade las que falten. Está en `.claude/agents/skin-designer.md`.

Para revisar todos los juegos sin cambiar nada:

```text
Usa el subagente skin-designer: revisa las skins
```

Para adaptar un juego:

```text
Usa el subagente skin-designer: rocas
```

Adapta un juego por ejecución. No puede ver el resultado, así que al terminar prueba las skins en el navegador.

## Agente mobile-porter

Subagente de Claude Code que revisa en un navegador real que los juegos y las páginas se vean y funcionen bien en el celular y en la computadora. Para los juegos sigue el [spec 11](specs/11-juegos-en-celular.md). Está en `.claude/agents/mobile-porter.md`.

Para revisar todo sin cambiar nada:

```text
Usa el subagente mobile-porter: revisa el sitio
```

Para corregir un juego o una página:

```text
Usa el subagente mobile-porter: corrige /salon en el celular
```

Corrige un juego o una página por ejecución. Usa Chrome y, si está instalado, WebKit, con Playwright en una carpeta temporal, sin añadirlo al proyecto. La emulación no reproduce todo lo de iOS: prueba también en un iPhone.

## Skills usadas

```bash
npx skills@latest add Klerith/fernando-skills
```
