"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Game } from "@/lib/games";
import { useUser } from "@/lib/session";

export default function GamePlayer({ game }: { game: Game }) {
  const router = useRouter();
  const user = useUser();
  // Puntuación y nivel cambian juntos en cada pulso del temporizador.
  const [{ score, level }, setRun] = useState({ score: 0, level: 1 });
  const [paused, setPaused] = useState(false);
  const name = user ? user.name : "INVITADO";
  const lives = 3;

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setRun((run) => {
        const next = run.score + Math.floor(10 + Math.random() * 90);
        return { score: next, level: next % 2500 < 100 ? run.level + 1 : run.level };
      });
    }, 220);
    return () => clearInterval(t);
  }, [paused]);

  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div className="hud-stat"><div className="l">Jugador</div><div className="v" style={{ color: "var(--ink)" }}>{name}</div></div>
          <div className="hud-stat"><div className="l">Puntuación</div><div className="v">{score.toLocaleString("es-ES")}</div></div>
          <div className="hud-stat lives"><div className="l">Vidas</div><div className="v">{"♥ ".repeat(lives).trim() || "—"}</div></div>
          <div className="hud-stat level"><div className="l">Nivel</div><div className="v">{String(level).padStart(2, "0")}</div></div>
        </div>
        <div className="hud-actions">
          <button className="btn yellow" onClick={() => setPaused((p) => !p)}>{paused ? "REANUDAR" : "PAUSA"}</button>
          <button className="btn magenta">FIN</button>
          <button className="btn ghost" onClick={() => router.push(`/juegos/${game.id}`)}>SALIR</button>
        </div>
      </div>

      <div className="crt">
        <div className="crt-screen">
          <div className="game-arena">
            <div className="grid-floor"></div>
            <div className="enemy e1"></div>
            <div className="enemy e2"></div>
            <div className="enemy e3"></div>
            <div className="player-ship"></div>
          </div>
          {paused && (
            <div className="crt-content" style={{ background: "rgba(0,0,0,0.6)", zIndex: 5 }}>
              <div>
                <div className="pixel neon-yellow" style={{ fontSize: 22 }}>EN PAUSA</div>
                <div className="mono" style={{ fontSize: 11, color: "var(--ink-dim)", marginTop: 10, letterSpacing: "0.16em" }}>PULSA REANUDAR PARA CONTINUAR</div>
              </div>
            </div>
          )}
        </div>
        <div className="crt-bottom">
          <span className="led">SEÑAL OK</span>
          <span>{game.title} · CRT-83 · 60 HZ</span>
          <span>CARGA · 1MB</span>
        </div>
      </div>
    </div>
  );
}
