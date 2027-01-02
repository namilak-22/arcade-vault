"use client";

import { type RefObject, useEffect, useEffectEvent, useRef } from "react";
import { useIsTouch } from "@/lib/device";
import { ENGINES } from "@/lib/engines/registry";
import type { EngineCallbacks, GameEngine } from "@/lib/engines/types";

// Recibe el id y no la definición: las funciones no cruzan desde el servidor.
export default function GameCanvas({
  gameId,
  engineRef,
  onStats,
  onGameOver,
}: EngineCallbacks & {
  gameId: string;
  engineRef: RefObject<GameEngine | null>; // para pausar y reiniciar desde fuera
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const definition = ENGINES[gameId];
  const touch = useIsTouch();

  // El motor no se recrea cuando cambian las funciones del padre.
  const handleStats = useEffectEvent(onStats);
  const handleGameOver = useEffectEvent(onGameOver);
  // touch se lee al crear: que cambie a media partida no la reinicia.
  const createEngine = useEffectEvent((canvas: HTMLCanvasElement) =>
    definition?.create(
      canvas,
      {
        onStats: (stats) => handleStats(stats),
        onGameOver: (score) => handleGameOver(score),
      },
      { touch },
    ),
  );

  // Con cacheComponents, el cleanup también se ejecuta al ocultar la ruta.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = createEngine(canvas);
    if (!engine) return;
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [definition, engineRef]);

  if (!definition) return null;

  return (
    <canvas
      ref={canvasRef}
      className="game-canvas"
      width={definition.width}
      height={definition.height}
    />
  );
}
