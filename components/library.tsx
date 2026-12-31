"use client";

import { useMemo, useState } from "react";
import GameCard from "@/components/game-card";
import { CATS, type Game } from "@/lib/games";

export default function Library({ games }: { games: Game[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<(typeof CATS)[number]>("TODOS");

  const cats = useMemo(() => CATS.filter((c) => c === "TODOS" || games.some((g) => g.cat === c)), [games]);
  // La categoría elegida puede quedarse sin juegos al actualizarse el catálogo.
  const selected = cats.includes(cat) ? cat : "TODOS";

  const filtered = useMemo(() => {
    return games.filter((g) => (selected === "TODOS" || g.cat === selected) && g.title.toLowerCase().includes(q.toLowerCase()));
  }, [games, q, selected]);

  return (
    <div className="fade-in">
      <section className="av-hero">
        <h1 className="flicker">ARCADE VAULT</h1>
        <div className="sub">INSERTA UNA MONEDA PARA JUGAR <span className="blink">_</span></div>
      </section>

      <div className="av-filters">
        <div className="av-search">
          <span className="ico">⌕</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar un juego por nombre…"
          />
        </div>
        <div className="av-chips">
          {cats.map((c) => (
            <button key={c} className={"chip" + (selected === c ? " active" : "")} onClick={() => setCat(c)}>{c}</button>
          ))}
        </div>
      </div>

      <div className="av-grid">
        {filtered.map((g) => (
          <GameCard key={g.id} game={g} />
        ))}
        {filtered.length === 0 && (
          <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: 80, color: "var(--ink-faint)" }}>
            <div className="pixel" style={{ fontSize: 14, color: "var(--magenta)", marginBottom: 12 }}>NO HAY RESULTADOS</div>
            <div>Intenta otra búsqueda o categoría.</div>
          </div>
        )}
      </div>
    </div>
  );
}
