import { notFound } from "next/navigation";
import { Suspense } from "react";
import GamePlayer from "@/components/game-player";
import { GAMES } from "@/lib/games";

export function generateStaticParams() {
  return GAMES.map((g) => ({ id: g.id }));
}

export default function PlayPage({ params }: PageProps<"/juegos/[id]/jugar">) {
  return (
    <Suspense>
      <Player params={params} />
    </Suspense>
  );
}

// params es dato de URL: se lee dentro de <Suspense> para que la navegación sea instantánea.
async function Player({ params }: Pick<PageProps<"/juegos/[id]/jugar">, "params">) {
  const { id } = await params;
  const game = GAMES.find((g) => g.id === id);
  if (!game) notFound();

  return <GamePlayer game={game} />;
}
