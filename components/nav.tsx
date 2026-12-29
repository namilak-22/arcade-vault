"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { signOut, useUser } from "@/lib/session";

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const user = useUser();
  const [open, setOpen] = useState(false);

  const homeClass = pathname === "/" ? "active" : "";
  const libraryClass = pathname === "/biblioteca" || pathname.startsWith("/juegos/") ? "active" : "";
  const hallClass = pathname === "/salon" ? "active" : "";
  const aboutClass = pathname === "/acerca" ? "active" : "";
  const authClass = pathname === "/acceso" ? "active" : "";
  const close = () => setOpen(false);
  const go = (href: string) => {
    close();
    router.push(href);
  };

  return (
    <>
      <nav className="av-nav">
        <div className="logo" onClick={() => go("/")}>
          <div className="logo-mark"></div>
          <div className="logo-text neon-cyan">ARCADE <span className="neon-magenta">VAULT</span></div>
        </div>
        <div className="links">
          <Link href="/" className={homeClass} onClick={close}>Inicio</Link>
          <Link href="/biblioteca" className={libraryClass} onClick={close}>Biblioteca</Link>
          <Link href="/salon" className={hallClass} onClick={close}>Salón de la Fama</Link>
          <Link href="/acerca" className={aboutClass} onClick={close}>Acerca de</Link>
        </div>
        <div className="spacer"></div>
        <div className="coin-counter">
          <span className="coin"></span>
          <span>CRÉDITOS · 03</span>
        </div>
        {user ? (
          <button className="btn ghost auth-btn" onClick={signOut}>{user.name} ▾</button>
        ) : (
          <button className="btn auth-btn" onClick={() => go("/acceso")}>Iniciar Sesión</button>
        )}
        <button className="btn ghost hamburger" onClick={() => setOpen(true)} aria-label="Menú">≡</button>
      </nav>

      <div className={"av-mobile-backdrop" + (open ? " open" : "")} onClick={close}></div>
      <aside className={"av-mobile-panel" + (open ? " open" : "")}>
        <div className="pixel neon-cyan" style={{ fontSize: 11, marginBottom: 16 }}>MENÚ</div>
        <Link href="/" className={homeClass} onClick={close}>Inicio</Link>
        <Link href="/biblioteca" className={libraryClass} onClick={close}>Biblioteca</Link>
        <Link href="/salon" className={hallClass} onClick={close}>Salón de la Fama</Link>
        <Link href="/acerca" className={aboutClass} onClick={close}>Acerca de</Link>
        <Link href="/acceso" className={authClass} onClick={close}>{user ? "Cuenta" : "Iniciar Sesión"}</Link>
        <div style={{ flex: 1 }}></div>
        <div className="pixel" style={{ fontSize: 9, color: "var(--ink-faint)", letterSpacing: "0.16em" }}>CRÉDITOS · 03</div>
      </aside>
    </>
  );
}
