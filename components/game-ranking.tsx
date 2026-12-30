import { connection } from "next/server";
import type { ReactNode } from "react";
import RetryButton from "@/components/retry-button";
import { getTopScores, type ScoreRow } from "@/lib/leaderboard";

const ROWS = 10;
const PODIUM = [" top1", " top2", " top3"];

export function RankingPanel({ children }: { children: ReactNode }) {
  return (
    <div className="leaderboard">
      <h3>MEJORES PUNTUACIONES</h3>
      {children}
    </div>
  );
}

export default async function GameRanking({ gameId }: { gameId: string }) {
  let rows: ScoreRow[];
  try {
    rows = await getTopScores(gameId, ROWS);
  } catch (error) {
    // Antes de pintar el error, para que no quede en la página prerenderizada.
    await connection();
    console.error(error);
    return (
      <RankingPanel>
        <div className="lb-state" role="alert">
          <p>NO SE PUDO CARGAR EL RANKING.</p>
          <RetryButton />
        </div>
      </RankingPanel>
    );
  }

  return (
    <RankingPanel>
      {rows.length === 0 && (
        <div className="lb-state">
          <p>AÚN NO HAY PUNTUACIONES</p>
        </div>
      )}
      {rows.map((r, i) => (
        <div key={r.rank} className={"lb-row" + (PODIUM[i] ?? "")}>
          <div className="rk">#{String(r.rank).padStart(2, "0")}</div>
          <div className="pl">
            {r.name}
            <div
              style={{
                fontSize: 10,
                color: "var(--ink-faint)",
                letterSpacing: "0.1em",
              }}
            >
              {r.date}
            </div>
          </div>
          <div className="sc">{r.score.toLocaleString("es-ES")}</div>
        </div>
      ))}
    </RankingPanel>
  );
}
