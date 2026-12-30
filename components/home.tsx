"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { FeatureIcon, FloatingSilhouettes, type FeatureIconKind } from "@/components/home-icons";
import type { Game } from "@/lib/games";

const FEATURES: { i: FeatureIconKind; t: string; d: string; c: string }[] = [
  { i: "GAMEPAD", t: "JUEGOS CLÁSICOS", d: "Arcades al estilo de siempre, listos para jugar en tu navegador.", c: "cyan" },
  { i: "FREE",    t: "100% GRATIS",      d: "Sin suscripciones, sin pagos ocultos. Todos los juegos disponibles de forma gratuita.", c: "yellow" },
  { i: "TROPHY",  t: "LADDER BOARDS",    d: "Compite con jugadores de todo el mundo. Escala el ranking y demuestra quién es el mejor.", c: "magenta" },
  { i: "ROCKET",  t: "SIEMPRE CRECIENDO",d: "Agregamos nuevos juegos constantemente. Vuelve seguido, siempre habrá algo nuevo que jugar.", c: "green" },
];

function MiniCard({ game, onClick }: { game: Pick<Game, "title" | "cat" | "cover">; onClick: () => void }) {
  return (
    <div className="mini-card" onClick={onClick}>
      <div className="mini-cover"><div className={"cover-bg " + game.cover}></div></div>
      <div className="mini-meta">
        <div className="mini-title">{game.title}</div>
        <div className="mini-cat">{game.cat}</div>
      </div>
    </div>
  );
}

export default function Home({ games }: { games: Game[] }) {
  const router = useRouter();
  const homeRef = useRef<HTMLDivElement>(null);
  const stats = [
    { n: String(games.length), u: games.length === 1 ? "JUEGO" : "JUEGOS", s: "Y CONTANDO" },
    { n: "GRATIS", u: "SIN DESCARGAS", s: "EN TU NAVEGADOR" },
    { n: "GLOBAL", u: "RANKING", s: "COMPITE CON EL MUNDO" },
  ];

  // Cada sección `.reveal` aparece una vez. Se buscan solo dentro de Inicio:
  // con `cacheComponents` las rutas ocultas siguen montadas.
  useEffect(() => {
    const els = homeRef.current?.querySelectorAll(".reveal");
    if (!els) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div ref={homeRef} className="home fade-in">
      {/* HERO */}
      <section className="home-hero">
        <FloatingSilhouettes />
        <div className="home-hero-inner">
          <div className="hero-eyebrow pixel neon-yellow">▸ INSERTA UNA MONEDA<span className="blink">_</span></div>
          <h1 className="home-title">
            <span className="line-1">EL ARCADE</span>
            <span className="line-2">CLÁSICO ESTÁ</span>
            <span className="line-3">DE VUELTA</span>
          </h1>
          <p className="home-sub">
            Juega los mejores clásicos directamente en tu navegador.<br/>
            Sin descargas. Sin costo. Solo diversión.
          </p>
          <div className="home-ctas">
            <button className="btn xl pulse" onClick={() => router.push("/biblioteca")}>▶  EXPLORAR JUEGOS</button>
            <button className="btn xl magenta" onClick={() => router.push("/acceso")}>✦  CREAR CUENTA</button>
          </div>
          <div className="hero-scroll" aria-hidden="true">
            <span>DESLIZA</span>
            <span className="arrow">▼</span>
          </div>
        </div>
      </section>

      {/* WHY */}
      <section className="home-section reveal">
        <div className="section-head">
          <div className="kicker pixel neon-magenta">{"// 01"}</div>
          <h2 className="section-title">¿POR QUÉ ARCADE VAULT?</h2>
          <div className="section-rule"></div>
        </div>
        <div className="feature-grid">
          {FEATURES.map((f, i) => (
            <div key={i} className={"feature-card " + f.c} style={{ transitionDelay: (i * 80) + "ms" }}>
              <FeatureIcon kind={f.i} />
              <div className="ft-title pixel">{f.t}</div>
              <div className="ft-desc">{f.d}</div>
            </div>
          ))}
        </div>
      </section>

      {/* GAMES PREVIEW */}
      <section className="home-section reveal">
        <div className="section-head">
          <div className="kicker pixel neon-cyan">{"// 02"}</div>
          <h2 className="section-title">JUEGOS DISPONIBLES AHORA</h2>
          <div className="section-rule"></div>
        </div>
        <div className="mini-rail">
          {games.slice(0, 6).map((g) => (
            <MiniCard key={g.id} game={g} onClick={() => router.push(`/juegos/${g.id}`)} />
          ))}
        </div>
        <div style={{ textAlign: "center", marginTop: 24 }}>
          <button className="btn lg" onClick={() => router.push("/biblioteca")}>VER TODOS LOS JUEGOS →</button>
        </div>
      </section>

      {/* STATS */}
      <section className="home-stats reveal">
        <div className="stats-inner">
          {stats.map((st, i) => (
            <div key={i} className="stat-block" style={{ transitionDelay: (i * 90) + "ms" }}>
              <div className="stat-n neon-yellow">{st.n}</div>
              <div className="stat-u pixel">{st.u}</div>
              <div className="stat-s">{st.s}</div>
            </div>
          ))}
        </div>
      </section>

      {/* PRICING */}
      <section className="home-section reveal">
        <div className="section-head">
          <div className="kicker pixel neon-green">{"// 03"}</div>
          <h2 className="section-title">PRECIOS</h2>
          <div className="section-rule"></div>
        </div>
        <div className="pricing-grid">
          <div className="price-card">
            <div className="pc-label pixel">PLAN ÚNICO</div>
            <div className="pc-name pixel">JUGADOR VAULT</div>
            <div className="pc-amount">
              <span className="pc-amount-n">$0</span>
              <span className="pc-amount-u">/ SIEMPRE</span>
            </div>
            <div className="pc-tag">SIN TRUCOS · SIN LETRA PEQUEÑA</div>
            <ul className="pc-list">
              <li>✔ Acceso a todos los juegos</li>
              <li>✔ Ranking global y salón de la fama</li>
              <li>✔ Sin anuncios entre partidas</li>
              <li>✔ Guarda tus puntuaciones</li>
              <li>✔ Nuevos juegos cada mes</li>
              <li>✔ Funciona en cualquier navegador</li>
            </ul>
            <button className="btn xl pulse" style={{ width: "100%" }} onClick={() => router.push("/acceso")}>EMPEZAR GRATIS →</button>
            <div className="pc-foot">No pedimos tarjeta. Nunca lo haremos.</div>
            <div className="pc-stamp pixel">FREE<br/>PLAY</div>
          </div>

          <div className="pricing-faq">
            <div className="faq-item">
              <div className="faq-q pixel">¿REALMENTE ES GRATIS?</div>
              <div className="faq-a">Sí. Arcade Vault es un proyecto sin fines de lucro hecho por amor a los clásicos. No hay versión &quot;premium&quot; escondida.</div>
            </div>
            <div className="faq-item">
              <div className="faq-q pixel">¿NECESITO CREAR CUENTA?</div>
              <div className="faq-a">No. Puedes jugar como invitado. Si quieres guardar tu puntuación y aparecer en el ranking, regístrate en 10 segundos.</div>
            </div>
            <div className="faq-item">
              <div className="faq-q pixel">¿CÓMO SOBREVIVEN SIN COBRAR?</div>
              <div className="faq-a">Es un proyecto comunitario. Si te gusta, compártelo. Esa es toda la moneda que aceptamos.</div>
            </div>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="home-final reveal">
        <h2 className="final-title pixel">¿LISTO PARA JUGAR?</h2>
        <button className="btn xl pulse final-cta" onClick={() => router.push("/biblioteca")}>INSERTAR MONEDA →</button>
        <div className="final-tag">Gratis. Sin registro obligatorio. Empieza en segundos.</div>
      </section>
    </div>
  );
}
