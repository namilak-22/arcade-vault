// Sustituye al juego en pantallas táctiles.
export default function KeyboardNotice() {
  return (
    <div className="kb-notice">
      <svg viewBox="0 0 200 80" aria-hidden="true">
        {/* Flechas y barra espaciadora, trazadas como las naves del juego */}
        <rect x="38" y="4" width="32" height="32" rx="3" />
        <rect x="2" y="40" width="32" height="32" rx="3" />
        <rect x="38" y="40" width="32" height="32" rx="3" />
        <rect x="74" y="40" width="32" height="32" rx="3" />
        <rect x="118" y="40" width="80" height="32" rx="3" />
        <path d="M54 27V14M48 19l6-6 6 6" />
        <path d="M25 56H12M17 50l-6 6 6 6" />
        <path d="M54 49v13M48 57l6 6 6-6" />
        <path d="M83 56h13M91 50l6 6-6 6" />
        <path d="M140 54v6h36v-6" />
      </svg>
      <p className="pixel neon-yellow">Necesitas un teclado</p>
      <p>Abre este juego en un ordenador para jugar.</p>
    </div>
  );
}
