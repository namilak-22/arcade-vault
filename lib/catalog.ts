import { cacheLife, cacheTag } from "next/cache";
import type { Category, Game } from "@/lib/games";
import type { Tables } from "@/lib/supabase/database.types";
import { createPublicClient } from "@/lib/supabase/public";

// Postgres marca como opcionales todas las columnas de una vista, aunque en
// `games` sean obligatorias. `cat` y `color` los garantizan sus `check`.
function toGame(row: Tables<"game_stats">): Game {
  return {
    id: row.id!,
    title: row.title!,
    short: row.short!,
    long: row.long!,
    cat: row.cat as Category,
    cover: row.cover!,
    color: row.color as Game["color"],
    best: row.best,
    plays: row.plays!,
  };
}

// Lanza el error para que no quede guardado en la caché.
export async function getGames(): Promise<Game[]> {
  "use cache";
  cacheTag("games", "scores");
  cacheLife("minutes");

  const { data, error } = await createPublicClient()
    .from("game_stats")
    .select("*")
    .order("sort_order");
  if (error) throw new Error(`No se pudo leer el catálogo: ${error.message}`);

  return data.map(toGame);
}

export async function getGame(id: string): Promise<Game | undefined> {
  const games = await getGames();
  return games.find((game) => game.id === id);
}
