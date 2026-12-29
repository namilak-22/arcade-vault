export type SavedScore = {
  game: string;
  score: number;
  name: string;
  at: number;
};

const KEY = "av_scores";

export function saveScore(entry: Omit<SavedScore, "at">) {
  try {
    const all: SavedScore[] = JSON.parse(localStorage.getItem(KEY) || "[]");
    all.push({ ...entry, at: Date.now() });
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Sin persistencia: la app sigue funcionando.
  }
}
