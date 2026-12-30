"use server";

import { updateTag } from "next/cache";
import { ENGINES } from "@/lib/engines/registry";
import { createAdminClient } from "@/lib/supabase/admin";

export type SaveScoreInput = { gameId: string; name: string; score: number };
export type SaveScoreResult = { ok: boolean };

const MAX_NAME = 10;
const MAX_SCORE = 9999999;

// La acción es un endpoint público: el tipo de `input` no garantiza nada en ejecución.
function parse(input: SaveScoreInput) {
  const { gameId, name, score } = input ?? {};
  if (typeof gameId !== "string" || typeof name !== "string") return null;
  // Solo los juegos con motor guardan puntuaciones.
  if (!Object.hasOwn(ENGINES, gameId)) return null;

  const player = name.trim().toUpperCase();
  // Se cuentan caracteres como lo hace Postgres, no unidades UTF-16.
  const length = [...player].length;
  if (length < 1 || length > MAX_NAME) return null;

  if (!Number.isInteger(score) || score < 0 || score > MAX_SCORE) return null;

  return { game_id: gameId, name: player, score };
}

export async function saveScore(
  input: SaveScoreInput,
): Promise<SaveScoreResult> {
  const row = parse(input);
  if (!row) return { ok: false };

  // El motivo del fallo se queda en el servidor.
  try {
    const { error } = await createAdminClient().from("scores").insert(row);
    if (error) throw new Error(error.message);
  } catch (error) {
    console.error("Puntuación: no se pudo guardar:", error);
    return { ok: false };
  }

  updateTag("scores");
  return { ok: true };
}
