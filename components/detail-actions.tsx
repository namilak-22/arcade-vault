"use client";

import { useRouter } from "next/navigation";

export default function DetailActions({ gameId }: { gameId: string }) {
  const router = useRouter();

  return (
    <div className="detail-actions">
      <button className="btn xl pulse" onClick={() => router.push(`/juegos/${gameId}/jugar`)}>▶  JUGAR AHORA</button>
      <button className="btn ghost lg" onClick={() => router.push("/biblioteca")}>VOLVER AL VAULT</button>
    </div>
  );
}
