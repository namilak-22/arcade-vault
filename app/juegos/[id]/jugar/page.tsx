import { notFound } from "next/navigation";
import { Suspense } from "react";
import GamePlayer from "@/components/game-player";
import { getGame, getGames } from "@/lib/catalog";
import { ENGINES } from "@/lib/engines/registry";

export async function generateStaticParams() {
  const games = await getGames();
  return games.map((g) => ({ id: g.id }));
}

export default function PlayPage({ params }: PageProps<"/juegos/[id]/jugar">) {
  return (
    <Suspense>
      <Player params={params} />
    </Suspense>
  );
}

// params es dato de URL: se lee dentro de <Suspense> para que la navegación sea instantánea.
async function Player({
  params,
}: Pick<PageProps<"/juegos/[id]/jugar">, "params">) {
  const { id } = await params;
  const game = await getGame(id);
  // Sin motor no hay nada que jugar.
  if (!game || !ENGINES[game.id]) notFound();

  return <GamePlayer game={game} />;
}
