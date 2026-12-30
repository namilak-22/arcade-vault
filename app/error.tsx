"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="av-error fade-in" role="alert">
      <h1 className="pixel neon-magenta">ERROR DE CARGA</h1>
      <p>
        No se pudo cargar esta pantalla. Espera unos segundos y vuelve a
        intentarlo.
      </p>
      <button type="button" className="btn yellow lg" onClick={() => retry()}>
        REINTENTAR
      </button>
    </div>
  );
}
