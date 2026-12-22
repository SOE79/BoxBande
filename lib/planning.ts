import { knownFillingLabels } from "./compartments";
import type { Child, Recipe, Row, Lunch, Ingredient } from "./model";
const norm = (s: string) => s.toLocaleLowerCase("de").trim();
export function allowed(
  c: Child,
  r: Pick<Recipe, "ingredients" | "allergens">,
) {
  const words = [
    ...r.ingredients.flatMap((i) => knownFillingLabels(i.name)),
    ...r.allergens,
  ].map(norm);
  return !c.excluded.some((x) => words.some((w) => w.includes(norm(x))));
}
export function rank(
  c: Child,
  recipes: Row<Recipe>[],
  history: Lunch[],
  recent: string[],
  pantry: string[],
  shared: string[],
) {
  const neutral = (n: number, d: number) => (d ? n / d : 0.5);
  return recipes
    .filter((r) => allowed(c, r.data) && r.data.minutes <= c.minutes)
    .map((row) => {
      const r = row.data,
        names = r.ingredients.map((i) => norm(i.name));
      const feedback = history
        .flatMap((l) => Object.entries(l.feedback))
        .filter(
          ([n, v]) =>
            names.includes(norm(n)) &&
            !["Unbekannt", "Nicht bewertbar"].includes(v),
        );
      const match = (set: string[]) =>
        set.length
          ? names.filter((n) => set.map(norm).includes(n)).length / names.length
          : 0.5;
      return {
        row,
        score:
          0.35 *
            neutral(
              feedback.filter(([, v]) => v === "Gerne gegessen").length,
              feedback.length,
            ) +
          0.2 * (recent.includes(row.id) ? 0 : 1) +
          0.15 * (1 - r.minutes / (c.minutes + 1)) +
          0.15 * match(pantry) +
          0.15 * match(shared),
      };
    })
    .sort((a, b) => b.score - a.score)
    .map((v) => v.row);
}
export function aggregate(all: Ingredient[]) {
  const map = new Map<string, Ingredient>();
  for (const i of all) {
    const unit = i.unit === "kg" ? "g" : i.unit === "l" ? "ml" : i.unit;
    const key = norm(i.name) + "|" + unit;
    const amount = i.amount * (["kg", "l"].includes(i.unit) ? 1000 : 1);
    const old = map.get(key);
    map.set(key, {
      ...i,
      unit,
      amount: Math.round(((old?.amount ?? 0) + amount) * 1000) / 1000,
    });
  }
  return [...map.values()];
}
