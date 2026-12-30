"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

// Vuelve a pedir los datos del servidor sin perder el estado de la página.
export default function RetryButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      className="btn yellow"
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      {pending ? "REINTENTANDO…" : "REINTENTAR"}
    </button>
  );
}
