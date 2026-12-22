"use client";
import { useState } from "react";
import { Clock, SlidersHorizontal } from "lucide-react";
import { Button } from "./ui/button";
import {
  fillings,
  optionsFor,
  packSection,
  sections,
  type Section,
} from "@/lib/compartments";
import type { Child, Ingredient } from "@/lib/model";

type Food = (typeof fillings)[Section][number];
function box(id: number, title: string, minutes: number, names: Food[]) {
  const slots = names.map((food) => {
    const category = sections.find((s) => fillings[s].some((n) => n === food))!;
    return { category, food };
  });
  return { id, title, minutes, slots };
}
const boxes = [
  box(1, "Apfel & Käsewürfel", 3, ["Apfel", "Gouda", "Weizenvollkornbrot"]),
  box(2, "Gurkensticks mit Hummus", 3, [
    "Gurke",
    "Hummus mit Tahin",
    "Knäckebrot aus Roggen",
  ]),
  box(3, "Mandarine & Käse­sticks", 4, [
    "Mandarine",
    "Emmentaler",
    "Roggenbrot",
  ]),
  box(4, "Erdbeeren & Mozzarella", 5, [
    "Erdbeeren",
    "Mozzarella",
    "Gurke",
    "Dinkelbrot",
  ]),
  box(5, "Birne & Paprika zum Dippen", 5, [
    "Birne",
    "Paprika",
    "Hummus mit Tahin",
    "Roggenbrot",
  ]),
  box(6, "Knusperbox mit Apfel", 4, [
    "Apfel",
    "Karotte",
    "Gouda",
    "Knäckebrot aus Roggen",
  ]),
  box(7, "Erdbeeren mit Joghurt", 2, ["Erdbeeren", "Naturjoghurt"]),
  box(8, "Gurke mit Kräuterquark", 2, ["Gurke", "Kräuterquark"]),
  box(9, "Bunte Frühstücksbox", 6, [
    "Mandarine",
    "Gouda",
    "Paprika",
    "Weizenvollkornbrot",
    "Gurke",
  ]),
];
export type BoxIdea = (typeof boxes)[number];
export default function BoxGallery({
  child,
  customize,
  pack,
}: {
  child?: Child;
  customize: (box: BoxIdea) => void;
  pack: (ingredients: Ingredient[], title: string, minutes: number) => void;
}) {
  const [count, select] = useState(0);
  const visible = boxes
    .filter(
      (b) =>
        (!count || b.slots.length === count) &&
        (!child || b.minutes <= child.minutes) &&
        b.slots.every((s) =>
          optionsFor(s.category, child).some((n) => n === s.food),
        ),
    )
    .sort(
      (a, b) =>
        Number(b.slots.length === child?.slots) -
        Number(a.slots.length === child?.slots),
    );
  return (
    <>
      <div
        className="box-counts"
        role="group"
        aria-label="Nach Fächerzahl filtern"
      >
        {[0, 2, 3, 4, 5].map((n) => (
          <button key={n} aria-pressed={count === n} onClick={() => select(n)}>
            {n ? n + " Fächer" : "Alle"}
          </button>
        ))}
      </div>
      {!visible.length && (
        <p role="status">
          Für diese Auswahl gibt es gerade keine passende Bildidee. Im
          Fächerplaner kannst du die Dose selbst zusammenstellen.
        </p>
      )}
      <div className="box-gallery">
        {visible.map((b) => {
          const ingredients = b.slots.map((s, i) =>
            packSection(s.category, s.food, i),
          );
          return (
            <article key={b.id}>
              <button
                className="box-picture"
                aria-label={b.title + " anpassen"}
                onClick={() => customize(b)}
              >
                <img
                  src={"/art/box-" + b.id + ".webp"}
                  alt={b.slots.map((s) => s.food).join(", ")}
                />
              </button>
              <div className="box-caption">
                <small>
                  <Clock size={15} />
                  {b.minutes} Min. · {b.slots.length} Fächer
                </small>
                <h3>{b.title}</h3>
                <p>{b.slots.map((s) => s.food).join(" · ")}</p>
                <div className="box-buttons">
                  <Button onClick={() => pack(ingredients, b.title, b.minutes)}>
                    Übernehmen
                  </Button>
                  <Button variant="outline" onClick={() => customize(b)}>
                    <SlidersHorizontal size={15} />
                    Anpassen
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <small>
        Produktzutaten prüfen und Stücke altersgerecht schneiden. Käse und Dips
        kühl transportieren.
      </small>
    </>
  );
}
