import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

// Cliente de solo lectura con la clave publishable. No usa cookies, así que se
// puede llamar dentro de funciones con `use cache`.
export function createPublicClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      // Sin esto Next guarda además cada petición en su caché de `fetch`, que no
      // lleva etiquetas: `updateTag` no la invalida y sobrevive entre builds. La
      // única caché debe ser la de `use cache`.
      global: {
        fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
      },
    },
  );
}
