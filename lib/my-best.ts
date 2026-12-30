import { formatDate } from "@/lib/format-date";
import type { ScoreRow } from "@/lib/leaderboard";
import { createClient } from "@/lib/supabase/client";

// El nombre tal como se guarda: recortado, en mayúsculas y de 10 como máximo.
export function toPlayerName(name: string): string {
  return [...name.trim().toUpperCase()].slice(0, 10).join("");
}

// Mejor marca de un nombre en un juego, con su puesto en el ranking completo.
// `null` si no tiene ninguna o si la consulta falla.
export async function getMyBest(
  gameId: string,
  name: string,
): Promise<ScoreRow | null> {
  const supabase = createClient();

  const best = await supabase
    .from("scores")
    .select("score, created_at")
    .eq("game_id", gameId)
    .eq("name", name)
    .order("score", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (best.error || !best.data) return null;
  const { score, created_at } = best.data;

  // Por delante van las puntuaciones mayores y los empates más antiguos.
  const ahead = await supabase
    .from("scores")
    .select("*", { count: "exact", head: true })
    .eq("game_id", gameId)
    .or(
      `score.gt.${score},and(score.eq.${score},created_at.lt."${created_at}")`,
    );
  if (ahead.error || ahead.count === null) return null;

  return { rank: ahead.count + 1, name, score, date: formatDate(created_at) };
}
