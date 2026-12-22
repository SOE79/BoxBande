import type { Child, Ingredient } from "./model";

export const fillings = {
  Obst: ["Apfel", "Birne", "Mandarine", "Banane", "Erdbeeren"],
  Käse: ["Gouda", "Emmentaler", "Mozzarella", "Butterkäse"],
  Brot: [
    "Weizenvollkornbrot",
    "Roggenbrot",
    "Dinkelbrot",
    "Knäckebrot aus Roggen",
  ],
  Gemüse: ["Gurke", "Paprika", "Karotte", "Kohlrabi"],
  Dip: ["Kräuterquark", "Naturjoghurt", "Hummus mit Tahin"],
} as const;
export type Section = keyof typeof fillings;
export const sections = Object.keys(fillings) as Section[];
function labels(section: Section, name: string) {
  if (section === "Käse")
    return [section, name, "Milch", "Kuhmilch", "Laktose", "Milcheiweiß"];
  if (section === "Brot")
    return [
      section,
      name,
      "Gluten",
      ...(name === "Dinkelbrot" ? ["Weizen"] : []),
    ];
  if (section === "Dip")
    return name.startsWith("Hummus")
      ? [section, name, "Sesam", "Kichererbsen"]
      : [section, name, "Milch", "Kuhmilch", "Laktose", "Milcheiweiß"];
  return [section, name];
}
export function knownFillingLabels(name: string) {
  const section = sections.find((s) =>
    fillings[s].some(
      (food) =>
        food.toLocaleLowerCase("de") === name.trim().toLocaleLowerCase("de"),
    ),
  );
  return section ? labels(section, name) : [name];
}
export function optionsFor(section: Section, child?: Child) {
  const excludes =
    child?.excluded
      .map((s) => s.trim().toLocaleLowerCase("de"))
      .filter(Boolean) ?? [];
  const score = (n: string) =>
    (child?.likes.includes(n) || child?.bread.includes(n) ? 1 : 0) -
    (child?.dislikes.includes(n) ? 1 : 0);
  return fillings[section]
    .filter(
      (n) =>
        !labels(section, n).some((l) =>
          excludes.some((e) => l.toLocaleLowerCase("de").includes(e)),
        ),
    )
    .sort((a, b) => score(b) - score(a));
}
export function packSection(
  section: Section,
  name: string,
  index: number,
): Ingredient {
  const bread = section === "Brot";
  return {
    name,
    amount: bread ? 1 : { Obst: 60, Käse: 25, Gemüse: 50, Dip: 30 }[section],
    unit: bread ? "Scheibe" : "g",
    group: bread
      ? "Backwaren"
      : section === "Obst" || section === "Gemüse"
        ? "Obst & Gemüse"
        : "Kühlregal",
    compartment: "Fach " + (index + 1) + " · " + section,
  };
}
