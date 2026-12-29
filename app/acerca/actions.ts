"use server";

import { Resend } from "resend";
import { CONTACT_LIMITS, type ContactInput, type ContactResult } from "@/lib/contact";

const DEFAULT_FROM = "onboarding@resend.dev";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// La acción es un endpoint público: el tipo de `input` no garantiza nada en ejecución.
function parse(input: ContactInput) {
  const { name, email, msg } = input ?? {};
  if (typeof name !== "string" || typeof email !== "string" || typeof msg !== "string") return null;

  const data = { name: name.trim(), email: email.trim(), msg: msg.trim() };
  if (!data.name || !data.email || !data.msg) return null;
  if (data.name.length > CONTACT_LIMITS.name) return null;
  if (data.email.length > CONTACT_LIMITS.email) return null;
  if (data.msg.length > CONTACT_LIMITS.msg) return null;
  if (/[\r\n]/.test(data.name)) return null; // va en el asunto
  if (!EMAIL_PATTERN.test(data.email)) return null;
  return data;
}

export async function sendContactMessage(input: ContactInput): Promise<ContactResult> {
  // Honeypot: se responde éxito para no dar pistas al bot.
  if (input?.website) return { ok: true };

  const data = parse(input);
  if (!data) return { ok: false };

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!apiKey || !to) {
    console.error("Contacto: falta RESEND_API_KEY o CONTACT_TO_EMAIL.");
    return { ok: false };
  }

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from: process.env.CONTACT_FROM_EMAIL || DEFAULT_FROM,
      to,
      replyTo: data.email,
      subject: `[Arcade Vault] Mensaje de ${data.name}`,
      text: `Nombre: ${data.name}\nCorreo: ${data.email}\n\n${data.msg}`,
    });
    if (error) {
      console.error(`Contacto: Resend rechazó el envío (${error.statusCode} ${error.name}): ${error.message}`);
      return { ok: false };
    }
    return { ok: true };
  } catch (error) {
    console.error(`Contacto: fallo al enviar: ${error instanceof Error ? error.message : String(error)}`);
    return { ok: false };
  }
}
