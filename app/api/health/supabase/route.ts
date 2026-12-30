import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Comprueba que la app puede conectar con Supabase. La respuesta no incluye el
// motivo del fallo: solo se registra en el servidor.
export async function GET() {
  // Fuera del try: se evalúa en cada petición, no en el build.
  await connection();

  try {
    const supabase = await createClient();
    const { error } = await supabase.storage.listBuckets();
    if (error) throw error;

    return Response.json({ ok: true });
  } catch (error) {
    console.error("Fallo al conectar con Supabase:", error);
    return Response.json({ ok: false }, { status: 503 });
  }
}
