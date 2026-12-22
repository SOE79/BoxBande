"use client";
import { useState } from "react";
import { Button } from "./ui/button";
import { X } from "lucide-react";
import { ratings, type Ingredient, type Kind } from "@/lib/model";
import { upload } from "./client";
import { PhotoCamera } from "./photo-camera";
export type Fields = Record<string, unknown>;
export const labels: Record<string, string> = {
  name: "Name",
  avatar: "Avatar",
  age: "Altersgruppe",
  place: "Einrichtung",
  likes: "Lieblingslebensmittel",
  dislikes: "Unbeliebte Lebensmittel",
  excluded: "Ausgeschlossene Zutaten",
  bread: "Bevorzugte Brotsorten",
  layout: "Aufteilung",
  slots: "Fächer",
  minutes: "Vorbereitung (Minuten)",
  notes: "Notizen",
  title: "Titel",
  description: "Kurzbeschreibung",
  categories: "Kategorien",
  steps: "Zubereitungsschritte",
  evening: "Am Vorabend",
  transport: "Kühlung und Transport",
  allergens: "Bekannte Allergene",
  checked: "Geprüft",
  swaps: "Austauschbare Zutaten",
  tags: "Tags",
  favorite: "Favorit",
  prompt: "Bildprompt",
  hook: "Instagram-Hook",
  reel: "Reel-Titel",
  video: "Videoprompt",
  voice: "Sprechertext",
  scene: "Szene",
  caption: "Caption",
  hashtags: "Hashtags",
  status: "Status",
  date: "Datum",
  available: "Schon vorhanden",
  amount: "Menge",
  unit: "Einheit",
  group: "Einkaufskategorie",
  locked: "Tag sperren",
  image: "Rezeptbild",
};
export const blankChild = {
  name: "",
  avatar: "Fuchs",
  age: "",
  place: "Kindergarten",
  likes: [],
  dislikes: [],
  excluded: [],
  bread: [],
  layout: "",
  slots: 3,
  minutes: 15,
  notes: "",
};
export const blankFood = {
  name: "",
  amount: 1,
  unit: "Stück",
  group: "Obst & Gemüse",
};
export function Editor({
  title,
  kind,
  initial,
  photoFirst = false,
  save,
  close,
}: {
  title: string;
  kind: Kind;
  initial: Fields;
  photoFirst?: boolean;
  save: (v: Fields) => Promise<void>;
  close: () => void;
}) {
  const [v, set] = useState(initial),
    [err, error] = useState(""),
    [camera, setCamera] = useState<string | null>(photoFirst ? "before" : null),
    [busy, working] = useState(false);
  const edit = (k: string, val: unknown) => set((s) => ({ ...s, [k]: val }));
  async function attachPhoto(key: string, photo: Blob) {
    setCamera(null);
    error("");
    working(true);
    try {
      const id = await upload(photo, kind === "editorial");
      edit(key, key === "image" ? "/api/photos/" + id : id);
    } catch (x) {
      error((x as Error).message);
    } finally {
      working(false);
    }
  }
  function photoField(key: string, value: unknown) {
    return (
      <fieldset key={key} className="photo-field">
        <legend>
          {key === "before"
            ? "Foto morgens"
            : key === "after"
              ? "Foto nachmittags"
              : "Rezeptbild"}
        </legend>
        {!!value && (
          <img
            className="thumb"
            src={key === "image" ? String(value) : "/api/photos/" + value}
            alt="Aktuelles Bild"
          />
        )}
        {camera === key ? (
          <PhotoCamera
            disabled={busy}
            close={() => setCamera(null)}
            onCapture={(photo) => void attachPhoto(key, photo)}
          />
        ) : (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => setCamera(key)}
          >
            Kamera öffnen
          </Button>
        )}
        <details open={camera === key || undefined}>
          <summary>Handykamera oder Galerie verwenden</summary>
          {[true, false].map((nativeCamera) => (
            <label key={String(nativeCamera)}>
              {nativeCamera
                ? "Mit der Handykamera aufnehmen"
                : "Aus der Galerie wählen"}
              <input
                type="file"
                accept="image/*"
                capture={nativeCamera ? "environment" : undefined}
                disabled={busy}
                onChange={(e) => {
                  const photo = e.currentTarget.files?.[0];
                  e.currentTarget.value = "";
                  if (photo) void attachPhoto(key, photo);
                }}
              />
            </label>
          ))}
        </details>
      </fieldset>
    );
  }
  return (
    <div className="veil">
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="dialog"
      >
        <header>
          <h2>{title}</h2>
          <button aria-label="Schließen" onClick={close}>
            <X />
          </button>
        </header>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            working(true);
            error("");
            try {
              await save(v);
              close();
            } catch (x) {
              error((x as Error).message);
            } finally {
              working(false);
            }
          }}
        >
          {photoFirst && photoField("before", v.before)}
          {Object.entries(v).map(([k, val]) => {
            if (
              (photoFirst && k === "before") ||
              ["childId", "recipeId", "week", "source"].includes(k) ||
              (kind === "plans" && k === "date")
            )
              return null;
            if (k === "ingredients") {
              const foods = val as Ingredient[];
              return (
                <fieldset key={k}>
                  <legend>Zutaten</legend>
                  {foods.map((f, i) => (
                    <div className="ingredient" key={i}>
                      {f.compartment && (
                        <strong style={{ gridColumn: "1 / -1" }}>
                          {f.compartment}
                        </strong>
                      )}
                      {(["name", "amount", "unit", "group"] as const).map(
                        (field) => (
                          <label key={field}>
                            {labels[field]}
                            <input
                              required
                              type={field === "amount" ? "number" : "text"}
                              step="any"
                              value={f[field]}
                              onChange={(e) =>
                                edit(
                                  k,
                                  foods.map((a, j) =>
                                    j === i
                                      ? {
                                          ...a,
                                          [field]:
                                            field === "amount"
                                              ? Number(e.target.value)
                                              : e.target.value,
                                        }
                                      : a,
                                  ),
                                )
                              }
                            />
                          </label>
                        ),
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          edit(
                            k,
                            foods.filter((_, j) => i !== j),
                          )
                        }
                      >
                        Entfernen
                      </button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => edit(k, [...foods, { ...blankFood }])}
                  >
                    Zutat ergänzen
                  </Button>
                </fieldset>
              );
            }
            if (k === "feedback")
              return (
                <fieldset key={k}>
                  <legend>Rückmeldung</legend>
                  {(v.ingredients as Ingredient[]).map((f, i) => (
                    <label key={i}>
                      {f.name}
                      <select
                        value={
                          (val as Record<string, string>)[f.name] ?? "Unbekannt"
                        }
                        onChange={(e) =>
                          edit(k, {
                            ...(val as object),
                            [f.name]: e.target.value,
                          })
                        }
                      >
                        {ratings.map((r) => (
                          <option key={r}>{r}</option>
                        ))}
                      </select>
                    </label>
                  ))}
                </fieldset>
              );
            if (["before", "after", "image"].includes(k))
              return photoField(k, val);
            const options: Record<string, string[]> = {
              avatar: ["Fuchs", "Bär", "Hase", "Igel"],
              place: ["Kindergarten", "Schule"],
              status: ["Entwurf", "Freigegeben"],
            };
            if (options[k])
              return (
                <label key={k}>
                  {labels[k]}
                  <select
                    value={String(val)}
                    onChange={(e) => edit(k, e.target.value)}
                  >
                    {options[k].map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </label>
              );
            if (typeof val === "boolean")
              return (
                <label className="check" key={k}>
                  <input
                    type="checkbox"
                    checked={val}
                    onChange={(e) => edit(k, e.target.checked)}
                  />
                  {labels[k]}
                </label>
              );
            if (Array.isArray(val))
              return (
                <label key={k}>
                  {labels[k]} (eine Angabe pro Zeile)
                  <textarea
                    defaultValue={val.join("\n")}
                    onChange={(e) =>
                      edit(
                        k,
                        e.target.value
                          .split("\n")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      )
                    }
                  />
                </label>
              );
            return (
              <label key={k}>
                {labels[k] ?? k}
                <input
                  value={String(val ?? "")}
                  type={
                    typeof val === "number"
                      ? "number"
                      : k === "date"
                        ? "date"
                        : "text"
                  }
                  step="any"
                  onChange={(e) =>
                    edit(
                      k,
                      typeof val === "number"
                        ? Number(e.target.value)
                        : e.target.value,
                    )
                  }
                />
              </label>
            );
          })}
          <p role="alert">{err}</p>
          <Button disabled={busy}>
            {busy ? "Bitte warten …" : "Speichern"}
          </Button>
        </form>
      </section>
    </div>
  );
}
