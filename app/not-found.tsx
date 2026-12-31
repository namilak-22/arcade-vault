import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Página no encontrada · Arcade Vault",
};

export default function NotFound() {
  return (
    <div className="av-404 fade-in">
      <h1>
        <span className="code" role="img" aria-label="Error 404">
          <span className="neon-magenta">4</span>
          {/* El cero es un asteroide vectorial, como los de Rocas. */}
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <polygon points="34,4 66,8 92,28 84,48 96,70 70,95 46,86 24,93 5,66 14,46 8,24" />
            <polygon points="42,32 62,35 68,55 54,70 34,62 32,44" />
          </svg>
          <span className="neon-magenta">4</span>
        </span>
        <span className="pixel title">PANTALLA NO ENCONTRADA</span>
      </h1>
      <p>Esta dirección no existe o el juego ya no está disponible.</p>
      <div className="actions">
        <Link href="/biblioteca" className="btn yellow lg">
          VER BIBLIOTECA
        </Link>
        <Link href="/" className="btn lg">
          IR AL INICIO
        </Link>
      </div>
    </div>
  );
}
