import Library from "@/components/library";
import { getGames } from "@/lib/catalog";

export default async function LibraryPage() {
  return <Library games={await getGames()} />;
}
