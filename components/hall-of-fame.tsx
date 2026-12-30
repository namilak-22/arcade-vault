"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import RetryButton from "@/components/retry-button";
import type { Game } from "@/lib/games";
import type { ScoreRow } from "@/lib/leaderboard";
import { getMyBest, toPlayerName } from "@/lib/my-best";
import { useUser } from "@/lib/session";

// Orden visual del podio: plata, oro, bronce.
const PODIUM = [
  { place: 2, medal: "silver" },
  { place: 1, medal: "gold" },
  { place: 3, medal: "bronze" },
];

function PodiumSlot({ place, medal, row }: { place: number; medal: string; row?: ScoreRow }) {
  const champion = place === 1;
  return (
    <div className={"podium-slot " + medal}>
      {champion && (
        <div className="pixel" style={{ fontSize: 9, color: "var(--gold)", letterSpacing: "0.18em" }}>CAMPEÓN</div>
      )}
      <div className="rank-num" style={champion ? { fontSize: 36, marginTop: 4 } : undefined}>0{place}</div>
      <div className="name">{row?.name ?? "---"}</div>
      <div className="score" style={champion ? { fontSize: 20 } : undefined}>{row?.score.toLocaleString("es-ES") ?? "---"}</div>
      <div className="date">{row?.date ?? "\u00a0"}</div>
    </div>
  );
}

export default function HallOfFame({
  games,
  rankings,
}: {
  games: Game[];
  rankings: Record<string, ScoreRow[] | null>; // null: no se pudo cargar
}) {
  const router = useRouter();
  const [tab, setTab] = useState(games[0].id);
  const rows = rankings[tab];
  const game = games.find((g) => g.id === tab)!;

  const user = useUser();
  const player = user ? toPlayerName(user.name) : "";
  // La marca se guarda con su clave para no enseñar la de otra pestaña o sesión.
  const key = `${tab}|${player}`;
  const [mine, setMine] = useState<{ key: string; row: ScoreRow | null }>();
  const myRow = player && mine?.key === key ? mine.row : null;

  // Se repite al cambiar el ranking y al volver a la ruta, que sigue montada.
  useEffect(() => {
    if (!player) return;
    let current = true;
    getMyBest(tab, player)
      .catch(() => null)
      .then((row) => {
        if (current) setMine({ key, row });
      });
    return () => {
      current = false;
    };
  }, [tab, player, key, rankings]);

  return (
    <div className="av-hall fade-in">
      <div className="hall-head">
        <h1>SALÓN DE LA FAMA</h1>
        <p className="pixel" style={{ fontSize: 10 }}>LOS NOMBRES QUE NUNCA SE BORRAN DE LA PANTALLA</p>
      </div>

      <div className="hall-tabs">
        {games.map((g) => (
          <button key={g.id} className={"chip" + (tab === g.id ? " active" : "")} onClick={() => setTab(g.id)}>{g.title}</button>
        ))}
      </div>

      {rows === null ? (
        <div className="hall-table">
          <div className="lb-state" role="alert">
            <p>NO SE PUDO CARGAR EL RANKING.</p>
            <RetryButton />
          </div>
        </div>
      ) : rows.length === 0 ? (
        <div className="hall-table">
          <div className="lb-state">
            <p>AÚN NO HAY PUNTUACIONES</p>
          </div>
        </div>
      ) : (
        <>
          <div className="podium">
            {PODIUM.map(({ place, medal }) => (
              <PodiumSlot key={place} place={place} medal={medal} row={rows[place - 1]} />
            ))}
          </div>

          <div className="hall-table">
            <div className="th">
              <div>RANGO</div>
              <div>JUGADOR</div>
              <div>PUNTUACIÓN</div>
              <div>FECHA</div>
            </div>
            {rows.map((r, i) => (
              <div
                key={tab + r.rank}
                className={"tr" + (i === 0 ? " top1" : i === 1 ? " top2" : i === 2 ? " top3" : "")}
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <div className="rk">#{String(r.rank).padStart(2, "0")}</div>
                <div className="pl">{r.name}</div>
                <div className="sc">{r.score.toLocaleString("es-ES")}</div>
                <div className="dt">{r.date}</div>
              </div>
            ))}
            {myRow && (
              <>
                <div className="tr you-label">▸ TU MEJOR MARCA EN {game.title}</div>
                <div className="tr you" style={{ animationDelay: `${rows.length * 50 + 50}ms` }}>
                  <div className="rk" style={{ color: "var(--yellow)" }}>#{String(myRow.rank).padStart(2, "0")}</div>
                  <div className="pl" style={{ color: "var(--yellow)" }}>{myRow.name}</div>
                  <div className="sc" style={{ color: "var(--yellow)", textShadow: "0 0 6px rgba(245,255,0,0.5)" }}>{myRow.score.toLocaleString("es-ES")}</div>
                  <div className="dt">{myRow.date}</div>
                </div>
              </>
            )}
          </div>
        </>
      )}

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <button className="btn lg" onClick={() => router.push("/biblioteca")}>VOLVER A LA BIBLIOTECA</button>
      </div>
    </div>
  );
}
