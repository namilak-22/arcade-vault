"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { saveScore } from "@/app/juegos/[id]/jugar/actions";
import GameCanvas from "@/components/game-canvas";
import KeyboardNotice from "@/components/keyboard-notice";
import TouchControls, { TouchZone } from "@/components/touch-controls";
import { useHydrated, useIsTouch } from "@/lib/device";
import { ENGINES } from "@/lib/engines/registry";
import type { EngineStats, GameEngine } from "@/lib/engines/types";
import type { Game } from "@/lib/games";
import { useUser } from "@/lib/session";
import { storeSkin, useStoredSkin } from "@/lib/skin";

export default function GamePlayer({ game }: { game: Pick<Game, "id" | "title"> }) {
  const router = useRouter();
  const user = useUser();
  const engineRef = useRef<GameEngine | null>(null);
  const isTouch = useIsTouch();
  const hydrated = useHydrated();
  const touch = ENGINES[game.id]?.touch;
  // Los juegos de deslizamiento todavía no se pueden jugar con el dedo.
  const needsKeyboard = isTouch && touch?.type === "swipe";
  // El motor no se crea hasta saber si el navegador es táctil.
  const hasCanvas = hydrated && !needsKeyboard;
  // Puntuación, nivel y vidas los da el motor. Hasta entonces (null), la barra usa los de ENGINES.
  const [run, setRun] = useState<EngineStats | null>(null);
  const { score, level, lives } = run ?? { score: 0, level: 1, lives: ENGINES[game.id]?.lives };
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [missingName, setMissingName] = useState(false);
  // Cambia con cada partida, para descartar respuestas de una anterior.
  const runRef = useRef(0);
  const [editedName, setEditedName] = useState<string | null>(null);
  const name = editedName ?? (user ? user.name : "INVITADO");

  // Sin skins en ENGINES, skin queda sin valor y la barra no tiene botón.
  const { skins, defaultSkin } = ENGINES[game.id] ?? {};
  const storedSkin = useStoredSkin(game.id);
  const skin =
    skins?.find((s) => s.id === storedSkin) ?? skins?.find((s) => s.id === defaultSkin) ?? skins?.[0];

  useEffect(() => {
    if (skin) engineRef.current?.setSkin?.(skin.id);
  }, [skin, hasCanvas]);

  const nextSkin = () => {
    if (!skins || !skin) return;
    storeSkin(game.id, skins[(skins.indexOf(skin) + 1) % skins.length].id);
  };

  // El motor sigue a la interfaz: se detiene en pausa y con el modal abierto.
  useEffect(() => {
    if (paused || over) engineRef.current?.pause();
    else engineRef.current?.resume();
  }, [paused, over, hasCanvas]);

  // Tecla P y pausa al ocultar la pestaña.
  // Con el modal abierto no hacen nada.
  useEffect(() => {
    if (needsKeyboard || over) return;
    const onKeyDown = (e: KeyboardEvent) => {
      // Sin repeticiones ni atajos del navegador (Cmd+P, Ctrl+P).
      if (e.code !== "KeyP" || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      setPaused((p) => !p);
    };
    const onVisibilityChange = () => {
      if (document.hidden) setPaused(true);
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [needsKeyboard, over]);

  const resetScreen = () => {
    setRun(null);
    setPaused(false);
    setOver(false);
    setSaveStatus("idle");
    setMissingName(false);
    runRef.current += 1;
  };

  const restart = () => {
    resetScreen();
    engineRef.current?.restart();
  };

  // Con cacheComponents la ruta oculta conserva su estado: se reinicia al salir.
  useLayoutEffect(() => {
    return () => {
      resetScreen();
      setEditedName(null);
    };
  }, []);

  // Sin pie ni márgenes grandes la página no se desplaza y el menú no tapa la barra.
  // El atributo se quita al ocultar la ruta.
  useLayoutEffect(() => {
    if (needsKeyboard) return;
    document.documentElement.dataset.engine = "";
    return () => {
      delete document.documentElement.dataset.engine;
    };
  }, [needsKeyboard]);

  const save = async () => {
    if (!name.trim()) {
      setMissingName(true);
      return;
    }
    const run = runRef.current;
    setSaveStatus("saving");
    let ok = false;
    try {
      ({ ok } = await saveScore({ gameId: game.id, name, score }));
    } catch {
      // Sin red la acción rechaza: se trata como un fallo más.
    }
    if (run === runRef.current) setSaveStatus(ok ? "saved" : "error");
  };

  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div className="hud-stat"><div className="l">Jugador</div><div className="v" style={{ color: "var(--ink)" }}>{name}</div></div>
          <div className="hud-stat"><div className="l">Puntuación</div><div className="v">{score.toLocaleString("es-ES")}</div></div>
          {lives !== undefined && (
            <div className="hud-stat lives"><div className="l">Vidas</div><div className="v">{"♥ ".repeat(lives).trim() || "—"}</div></div>
          )}
          <div className="hud-stat level"><div className="l">Nivel</div><div className="v">{String(level).padStart(2, "0")}</div></div>
        </div>
        <div className="hud-actions">
          {/* Se quita el foco para que Espacio no vuelva a pulsar el botón. */}
          {skin && (
            <button className="btn skin" disabled={needsKeyboard} onClick={(e) => { e.currentTarget.blur(); nextSkin(); }}>SKIN: {skin.name.toUpperCase()}</button>
          )}
          <button className="btn yellow" disabled={needsKeyboard} onClick={(e) => { e.currentTarget.blur(); setPaused((p) => !p); }}>{paused ? "REANUDAR" : "PAUSA"}</button>
          <button className="btn magenta" disabled={needsKeyboard} onClick={(e) => { e.currentTarget.blur(); setOver(true); }}>FIN</button>
          <button className="btn ghost" onClick={() => router.push(`/juegos/${game.id}`)}>SALIR</button>
        </div>
      </div>

      <TouchZone
        controls={isTouch && touch?.type === "drag" ? touch : null}
        active={!paused && !over}
        onPress={(code) => engineRef.current?.press(code)}
        onRelease={(code) => engineRef.current?.release(code)}
        onAim={(x) => engineRef.current?.aim?.(x)}
      >
        <div className={needsKeyboard ? "crt" : "crt has-engine"}>
          <div className="crt-screen">
            {needsKeyboard ? (
              <KeyboardNotice />
            ) : (
              hasCanvas && (
                <GameCanvas
                  gameId={game.id}
                  engineRef={engineRef}
                  onStats={setRun}
                  onGameOver={() => setOver(true)}
                />
              )
            )}
            {paused && !needsKeyboard && (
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
      </TouchZone>

      {hasCanvas && isTouch && touch?.type === "buttons" && (
        <TouchControls
          buttons={touch.buttons}
          active={!paused && !over}
          onPress={(code, repeat) => engineRef.current?.press(code, repeat)}
          onRelease={(code) => engineRef.current?.release(code)}
        />
      )}

      {over && (
        <div className="modal-bd">
          <div className="modal">
            <h2>FIN DEL JUEGO</h2>
            <div className="final-label">PUNTUACIÓN FINAL</div>
            <div className="final">{score.toLocaleString("es-ES")}</div>
            {saveStatus === "saved" ? (
              <div className="toast-saved" role="status">▸ PUNTUACIÓN GUARDADA_</div>
            ) : (
              <>
                <div className="input-row">
                  <input
                    value={name}
                    onChange={(e) => {
                      setEditedName(e.target.value.toUpperCase().slice(0, 10));
                      setMissingName(false);
                    }}
                    placeholder="TUS INICIALES"
                    aria-label="Tus iniciales"
                    aria-invalid={missingName}
                  />
                  <button className="btn yellow" disabled={saveStatus === "saving"} onClick={save}>
                    {saveStatus === "saving" ? "GUARDANDO…" : saveStatus === "error" ? "REINTENTAR" : "GUARDAR PUNTUACIÓN"}
                  </button>
                </div>
                {missingName ? (
                  <p className="modal-error" role="alert">ESCRIBE TUS INICIALES PARA GUARDAR.</p>
                ) : (
                  saveStatus === "error" && (
                    <p className="modal-error" role="alert">NO SE PUDO GUARDAR TU PUNTUACIÓN. INTÉNTALO DE NUEVO.</p>
                  )
                )}
              </>
            )}
            <div className="actions">
              <button className="btn" onClick={restart}>JUGAR DE NUEVO</button>
              <button className="btn magenta" onClick={() => router.push("/biblioteca")}>VOLVER AL VAULT</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
