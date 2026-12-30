import { connection } from "next/server";
import { Suspense } from "react";
import HallOfFame from "@/components/hall-of-fame";
import { getGames } from "@/lib/catalog";
import { getTopScores, type ScoreRow } from "@/lib/leaderboard";

const ROWS = 12;

export default function HallOfFamePage() {
  return (
    <Suspense
      fallback={
        <div className="av-hall">
          <div className="lb-state" role="status">
            <p>CARGANDO…</p>
          </div>
        </div>
      }
    >
      <Hall />
    </Suspense>
  );
}

// Carga el ranking de todas las pestañas: cambiar de juego no consulta la base.
async function Hall() {
  const games = await getGames();
  const rankings = await Promise.all(
    games.map(async (game) => [game.id, await loadRanking(game.id)] as const),
  );

  return <HallOfFame games={games} rankings={Object.fromEntries(rankings)} />;
}

// `null` si falla: el resto de los rankings se sigue mostrando.
async function loadRanking(gameId: string): Promise<ScoreRow[] | null> {
  try {
    return await getTopScores(gameId, ROWS);
  } catch (error) {
    // Antes de pintar el error, para que no quede en la página prerenderizada.
    await connection();
    console.error(error);
    return null;
  }
}
