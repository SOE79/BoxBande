"use client";
import { useState } from "react";
import { PanelsTopLeft, ChevronDown } from "lucide-react";
import { Button } from "./ui/button";
import {
  sections,
  optionsFor,
  packSection,
  type Section,
} from "@/lib/compartments";
import type { Child, Ingredient } from "@/lib/model";

export default function Compartments({
  child,
  pack,
}: {
  child?: Child;
  pack: (foods: Ingredient[]) => void;
}) {
  const [count, setCount] = useState(child?.slots ?? 3);
  const [choices, setChoices] = useState<
    Record<number, { category: Section; food?: string }>
  >({});
  const slots = Array.from({ length: count }, (_, i) => {
    const category = choices[i]?.category ?? sections[i % sections.length];
    const options = optionsFor(category, child);
    const saved = choices[i]?.food;
    return {
      category,
      options,
      food:
        saved && options.some((n) => n === saved)
          ? saved
          : options[
              Math.floor(i / sections.length) % Math.max(options.length, 1)
            ],
    };
  });
  return (
    <details className="compartments">
      <summary>
        <PanelsTopLeft aria-hidden="true" />
        <span>
          <strong>Ideen nach Fächern</strong>
          <small>Obst, Käse, Brot und mehr kombinieren</small>
        </span>
        <ChevronDown size={18} />
      </summary>
      <div className="compartment-body">
        <label>
          Anzahl der Fächer
          <select
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
          >
            {Array.from({ length: 30 }, (_, i) => (
              <option key={i} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </select>
        </label>
        <div className="slot-grid">
          {slots.map(({ category, options, food }, i) => (
            <fieldset key={i}>
              <legend>Fach {i + 1}</legend>
              <label>
                Kategorie
                <select
                  value={category}
                  onChange={(e) =>
                    setChoices({
                      ...choices,
                      [i]: { category: e.target.value as Section },
                    })
                  }
                >
                  {sections.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Füllung
                <select
                  disabled={!options.length}
                  value={food ?? ""}
                  onChange={(e) =>
                    setChoices({
                      ...choices,
                      [i]: { category, food: e.target.value },
                    })
                  }
                >
                  {!options.length && (
                    <option value="">Keine passende Füllung</option>
                  )}
                  {options.map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
            </fieldset>
          ))}
        </div>
        <small>
          Bei Brot, Käse und Dips die Zutatenliste des Produkts prüfen.
        </small>
        <Button
          variant="outline"
          disabled={!slots.some((s) => s.options.length > 1)}
          onClick={() => {
            const next = { ...choices };
            slots.forEach(({ category, options, food }, i) => {
              if (options.length)
                next[i] = {
                  category,
                  food: options[
                    (options.findIndex((n) => n === food) + 1) % options.length
                  ],
                };
            });
            setChoices(next);
          }}
        >
          Andere Kombination vorschlagen
        </Button>
        {child ? (
          <Button
            disabled={slots.some((s) => !s.food)}
            onClick={() =>
              pack(slots.map((s, i) => packSection(s.category, s.food!, i)))
            }
          >
            Als Brotdose übernehmen
          </Button>
        ) : (
          <p>Zum Speichern ein Kinderprofil unter „Familie“ anlegen.</p>
        )}
      </div>
    </details>
  );
}
