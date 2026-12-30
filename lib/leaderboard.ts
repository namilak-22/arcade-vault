import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

export type ScoreRow = {
  rank: number;
  name: string;
  score: number;
  date: string; // DD/MM/AAAA, UTC
};

const dateFormat = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

// Una fila por partida. En empate gana la más antigua.
// Lanza el error para que no quede guardado en la caché.
export async function getTopScores(
  gameId: string,
  limit: number,
): Promise<ScoreRow[]> {
  "use cache";
  cacheTag("scores");
  cacheLife("minutes");

  const { data, error } = await createPublicClient()
    .from("scores")
    .select("name, score, created_at")
    .eq("game_id", gameId)
    .order("score", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error) throw new Error(`No se pudo leer el ranking: ${error.message}`);

  return data.map((row, i) => ({
    rank: i + 1,
    name: row.name,
    score: row.score,
    date: dateFormat.format(new Date(row.created_at)),
  }));
}
