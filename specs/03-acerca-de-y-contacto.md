# SPEC 03 — Acerca de y formulario de contacto

> **Status:** Implementado
> **Depends on:** SPEC 01, SPEC 02
> **Date:** 2026-12-29
> **Objective:** Portar a Next.js la pantalla "Acerca de" en `/acerca` y enviar por correo con Resend los mensajes de su formulario de contacto.

**Estados válidos:** `Borrador`, `En revisión`, `Aprobado`, `Implementado`, `Obsoleto`.

---

## Contexto

- El prototipo está en `references/templates/home-about/`. Las fuentes son `about.jsx`, `nav.jsx` y `styles.css`.
- `arcade-vault-standalone.html` sirve como referencia visual.
- El prototipo simula el envío: solo comprueba que los tres campos no estén vacíos y muestra la terminal de éxito.
- El proyecto todavía no tiene código de servidor propio ni variables de entorno.
- Antes de escribir código hay que leer las guías que pide `AGENTS.md`. Están en `node_modules/next/dist/docs/app/`:
  - `guides/server-actions.md`, `guides/forms.md` y `guides/data-security.md`.
  - `api-reference/directives/use-server.md`.
  - `guides/environment-variables.md`.
- Antes de usar Resend hay que leer su documentación actual (<https://resend.com/docs>).

Este spec cambia tres puntos del SPEC 02, que no se edita:

| SPEC 02 | Desde este spec |
| --- | --- |
| La barra y el panel móvil no muestran "Acerca de". | Lo muestran. |
| El menú queda: Inicio, Biblioteca, Salón de la Fama. | Se añade "Acerca de" al final. |
| "Acerca de" usará un formulario simulado. | El formulario envía un correo real. |

## Scope

**In:**

- Ruta `/acerca`: cabecera con la misión, tres destacados, separador animado y sección de contacto.
- Enlace "Acerca de" en la barra y en el panel móvil.
- Estilos de "Acerca de" en `app/globals.css`.
- Envío del formulario con una Server Action y Resend.
- Estados de envío: validación, enviando, éxito y error.
- Honeypot y límites de longitud validados en el servidor.
- `.env.template` versionado.
- Réplica exacta de textos y comportamiento del prototipo, salvo lo que añade el envío real.

**Fuera de alcance (para futuros specs):**

- Verificar un dominio propio en Resend.
- Correo de confirmación para el visitante.
- Plantilla HTML del correo.
- Rate limit y CAPTCHA.
- Guardar los mensajes en una base de datos.
- Gamepad en pantalla.
- Configurar un test runner.

## Data model

No se persiste nada: los mensajes solo viajan por correo.

```ts
// lib/contact.ts — tipos y límites que comparten el formulario y la acción
type ContactInput = {
  name: string;
  email: string;
  msg: string;
  website: string; // honeypot, debe llegar vacío
};
type ContactResult = { ok: true } | { ok: false };
// Exporta CONTACT_LIMITS = { name: 50, email: 254, msg: 2000 }.

// app/acerca/actions.ts — "use server"
// Exporta sendContactMessage(input: ContactInput): Promise<ContactResult>.
```

Variables de entorno, leídas solo en el servidor (sin prefijo `NEXT_PUBLIC_`):

| Variable | Obligatoria | Valor |
| --- | --- | --- |
| `RESEND_API_KEY` | Sí | Clave de API de Resend. |
| `CONTACT_TO_EMAIL` | Sí | Destino. Sin dominio verificado, debe ser el correo de la cuenta de Resend. |
| `CONTACT_FROM_EMAIL` | No | Remitente. Por defecto `onboarding@resend.dev`. |

Correo enviado, en texto plano:

| Campo | Contenido |
| --- | --- |
| `from` | `CONTACT_FROM_EMAIL` |
| `to` | `CONTACT_TO_EMAIL` |
| `replyTo` | Correo del visitante |
| `subject` | `[Arcade Vault] Mensaje de {nombre}` |
| `text` | Nombre, correo y mensaje |

## Implementation plan

Cada paso deja la aplicación ejecutable.

1. Añadir a `@layer components` de `app/globals.css` el bloque `ABOUT PAGE` de `home-about/styles.css`, desde `.about` hasta `.term-body .caret`, con sus keyframes `pxblink` y `shake`. `.reveal`, `.fade-in` y `blink` ya existen y no se copian.
2. Crear `components/about.tsx` con la cabecera, los destacados, sus iconos y el separador. Crear `app/acerca/page.tsx` que lo renderice.
3. Añadir a `components/about.tsx` la animación de aparición, limitada a su contenedor, como en `components/home.tsx`.
4. Crear `components/contact-form.tsx` con la sección de contacto y el envío simulado del prototipo (sacudida y terminal de éxito). Usarlo en `components/about.tsx`.
5. Añadir "Acerca de" a la barra y al panel en `components/nav.tsx`.
6. Instalar `resend`. Crear `.env.template` y añadir `!.env.template` a `.gitignore`.
7. Crear `lib/contact.ts` y `app/acerca/actions.ts`: validar, descartar el honeypot y enviar con Resend.
8. Conectar `components/contact-form.tsx` con la acción: honeypot, `maxLength`, estado "enviando" y mensaje de error.
9. Reiniciar la terminal y el error al ocultarse la ruta.

## Comportamiento que hay que respetar

**Navegación**

- El menú queda: Inicio, Biblioteca, Salón de la Fama, Acerca de. El panel móvil mantiene además Iniciar Sesión o Cuenta.
- "Acerca de" es un `<Link>` y está activo solo en `/acerca`.
- La pantalla es igual con y sin sesión.

**Formulario**

- Los campos visibles son controlados. Lo escrito solo se borra tras un envío correcto.
- Si algún campo está vacío o solo tiene espacios, el formulario se sacude 400 ms y no se envía.
- El formato del correo lo comprueba además el navegador con `type="email"`.
- Mientras envía, el botón muestra `ENVIANDO…` y está deshabilitado. No se puede enviar dos veces.
- En éxito aparece la terminal del prototipo, con el nombre en mayúsculas.
- `ENVIAR OTRO MENSAJE` vuelve al formulario vacío.
- En error aparece sobre el botón `[ERR] NO SE PUDO ENVIAR EL MENSAJE. INTÉNTALO DE NUEVO EN UNOS MINUTOS.` y el formulario se sacude. Los campos conservan su texto.
- El mensaje de error desaparece al volver a enviar.
- El prototipo no diseña los estados "enviando" y "error". Se diseñan con `/frontend-design`, como pide `CLAUDE.md`, dentro del tema actual.

**Servidor**

- La acción valida de nuevo tipos, campos no vacíos (tras `trim`), formato del correo y límites. No confía en el cliente.
- `name` no admite saltos de línea, porque va en el asunto.
- Si `website` llega con contenido, la acción responde `ok: true` sin enviar nada.
- Si falta una variable obligatoria, Resend devuelve un error o la llamada lanza una excepción, la acción responde `ok: false`.
- El detalle del fallo se registra en el servidor y no llega al navegador.
- El cliente de Resend se crea dentro de la acción, para que el build no necesite la clave.
- Si la llamada a la acción falla por red, el formulario muestra el mismo error.

**Honeypot**

- Es un campo `website` fuera de la vista, con `tabIndex={-1}`, `autoComplete="off"` y `aria-hidden`.
- No es controlado: su valor se lee del DOM al enviar, para detectar a los bots que lo rellenan sin disparar eventos.

**Estado entre rutas**

Con `cacheComponents`, `/acerca` conserva su estado al navegar.

- El texto no enviado se conserva.
- La terminal de éxito y el mensaje de error se quitan al ocultarse la ruta, con un cleanup de `useLayoutEffect`.
- Si el envío termina cuando la ruta ya está oculta, el resultado se ve al volver.

## Acceptance criteria

**Build**

- [ ] `npm run build` termina sin errores, también sin `.env.local`.
- [ ] `npm run lint` termina sin errores.
- [ ] La consola no muestra errores ni avisos de hidratación al recargar `/acerca`.
- [ ] `git ls-files` incluye `.env.template` y no incluye `.env.local`.

**Pantalla y navegación**

- [ ] `/acerca` carga al abrir la URL directamente.
- [ ] La barra y el panel móvil muestran "Acerca de" en cuarto lugar.
- [ ] "Acerca de" está activo en `/acerca` y en ninguna otra ruta.
- [ ] Se ven 3 destacados, 24 píxeles en el separador y 3 avisos de contacto.
- [ ] Ir a `/` y volver a `/acerca` no deja ninguna sección invisible.

**Formulario**

- [ ] Enviar con un campo vacío o solo con espacios sacude el formulario y no envía nada.
- [ ] Con las variables configuradas, llega un correo a `CONTACT_TO_EMAIL` con el asunto, el nombre, el correo y el mensaje escritos.
- [ ] "Responder" en ese correo apunta al correo del visitante.
- [ ] Durante el envío el botón muestra `ENVIANDO…` y está deshabilitado.
- [ ] Tras el envío aparece la terminal con el nombre en mayúsculas.
- [ ] `ENVIAR OTRO MENSAJE` muestra los tres campos vacíos.
- [ ] Sin `RESEND_API_KEY`, enviar muestra el mensaje `[ERR]` y conserva lo escrito.
- [ ] Tras ejecutar `document.querySelector('[name=website]').value = 'x'` en la consola, enviar muestra éxito y no llega ningún correo.
- [ ] Escribir sin enviar, salir y volver conserva el texto.
- [ ] Enviar, esperar la terminal, salir y volver muestra el formulario vacío.
- [ ] La clave de Resend no aparece en los archivos de `.next/static`.

**Fidelidad**

- [ ] `/acerca` coincide visualmente con el prototipo a 1280 px y a 390 px de ancho.

Para comparar, abrir `references/templates/home-about/arcade-vault-standalone.html` y pulsar "Acerca de".

## Decisions

- **Sí:** un solo spec para la pantalla y el envío. El formulario es la única lógica nueva.
- **Sí:** ruta `/acerca`, acordada en el SPEC 02.
- **Sí:** envío real con Resend. Sustituye al formulario simulado previsto en el SPEC 02.
- **Sí:** remitente `onboarding@resend.dev` mientras no haya dominio. Las direcciones van en variables para cambiarlo sin tocar código.
- **Sí:** Server Action. **No:** Route Handler; ningún otro cliente usa el envío.
- **Sí:** texto plano al equipo con `replyTo`. **No:** HTML ni copia al visitante.
- **Sí:** honeypot y límites de 50, 254 y 2000 caracteres. **No:** rate limit en memoria, poco fiable entre instancias.
- **Sí:** error dentro del formulario. **No:** terminal de error.
- **Sí:** conservar el borrador y quitar la terminal al salir. **No:** reiniciar todo.
- **Sí:** `.env.template` versionado.
- **Sí:** corregir el desborde de la barra que también tiene el prototipo: sin créditos entre 841 y 1000 px y botón de acceso más junto por debajo de 400 px.
- **Sí:** `components/contact-form.tsx` separado de `components/about.tsx`, para aislar la lógica de envío.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Sin rate limit, un bot que evite el honeypot puede agotar la cuota de Resend. | Se acepta por ahora; el rate limit irá en otro spec si hace falta. |
| Sin dominio verificado, el envío falla si `CONTACT_TO_EMAIL` no es el correo de la cuenta de Resend. | Se indica en `.env.template` y el fallo queda en el registro del servidor. |
| Los correos de prueba caen en spam. | Revisar la carpeta de spam al verificar. |
| El autocompletado del navegador rellena `website` y un visitante real recibe un falso éxito. | `autoComplete="off"`; probar el envío con los campos autocompletados. |
| La clave se filtra al repositorio o al navegador. | Solo en `.env.local` y en el servidor, con su criterio de aceptación. |

## Qué **no** incluye este spec

- Dominio propio.
- Confirmación al visitante ni plantillas HTML.
- Rate limit ni CAPTCHA.
- Almacenamiento de mensajes.
- Gamepad en pantalla.

Cada uno, si llega, va en su propio spec.
