"use client";
import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { request, download } from "./client";
import { newRecipe, type Profile } from "./workspace";
import type { Data, Kind } from "@/lib/model";
import type { Fields } from "./editor";
import type { Usage } from "@/lib/ai";
type AI = {
  ready: boolean;
  configured: boolean;
  etag?: string;
  settings: {
    enabled: boolean;
    model: string;
    budget: number | null;
    eurPerUsd: number;
  };
  events: Usage[];
};
type Member = Profile & { etag: string };
export default function Account({
  admin,
  childId,
  user,
  data,
  editor,
  refresh,
}: {
  admin: boolean;
  childId: string;
  user: Profile;
  data: Data;
  editor: (v: {
    kind: Kind;
    title: string;
    initial: Fields;
    id?: string;
    etag?: string;
  }) => void;
  refresh: () => Promise<void>;
}) {
  const [ai, setAI] = useState<AI | null>(null),
    [members, setMembers] = useState<Member[]>([]),
    [msg, notice] = useState(""),
    [busy, wait] = useState(false),
    [feature, selectFeature] = useState("Rezept generieren"),
    [result, setResult] = useState(""),
    [key, token] = useState(""),
    [file, setFile] = useState<File | null>(null),
    [usage, setUsage] = useState<{ bytes: number; count: number } | null>(null);
  async function load() {
    if (admin) setMembers((await request<{ users: Member[] }>("admin")).users);
    else setAI(await request<AI>("ai"));
  }
  useEffect(() => {
    let active = true;
    const get = admin
      ? request<{ users: Member[] }>("admin").then(
          (v) => active && setMembers(v.users),
        )
      : request<AI>("ai").then((v) => active && setAI(v));
    get.catch((e) => active && notice(e.message));
    return () => {
      active = false;
    };
  }, [admin]);
  async function run(f: () => Promise<void>) {
    wait(true);
    notice("");
    try {
      await f();
      await load();
      notice("Gespeichert oder erfolgreich ausgeführt.");
    } catch (e) {
      notice((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const call = (path: string, b: unknown) =>
    run(async () => {
      await request(path, b);
    });
  const inputs = (form: HTMLFormElement) =>
    Object.fromEntries(new FormData(form));
  return (
    <section className="settings">
      {msg && (
        <p role="status" className="notice">
          {msg}
        </p>
      )}
      <fieldset disabled={busy}>
        {admin ? (
          <>
            <article>
              <h2>Benutzerverwaltung</h2>
              <form
                autoComplete="off"
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const { memberEmail, memberPassword, ...fields } =
                    inputs(form);
                  void run(async () => {
                    await request("admin", {
                      ...fields,
                      action: "create",
                      email: memberEmail,
                      password: memberPassword,
                    });
                    form.reset();
                  });
                }}
              >
                <label>
                  Anzeigename
                  <input required name="name" />
                </label>
                <label>
                  E-Mail des neuen Benutzers
                  <input
                    required
                    name="memberEmail"
                    type="email"
                    autoComplete="off"
                    data-1p-ignore
                    data-lpignore="true"
                    data-keeper-ignore="true"
                  />
                </label>
                <label>
                  Startpasswort
                  <input
                    name="memberPassword"
                    type="password"
                    autoComplete="new-password"
                    data-1p-ignore
                    data-lpignore="true"
                    data-keeper-ignore="true"
                    required
                    minLength={12}
                  />
                </label>
                <label>
                  Rolle
                  <select name="role">
                    <option>Familienmitglied</option>
                    <option>Administrator</option>
                  </select>
                </label>
                <label>
                  Familie
                  <select name="family">
                    <option value={user.family}>Meine Familie</option>
                    <option value="neu">Neue Familie</option>
                    {[...new Set(members.map((m) => m.family))]
                      .filter((f) => f !== user.family)
                      .map((f) => (
                        <option key={f}>{f}</option>
                      ))}
                  </select>
                </label>
                <div className="actions">
                  <Button>Benutzer anlegen</Button>
                  <Button type="reset" variant="outline">
                    Formular leeren
                  </Button>
                </div>
              </form>
              {members.map((m) => (
                <details key={m.id}>
                  <summary>
                    {m.name} · {m.active ? m.role : "Deaktiviert"}
                  </summary>
                  <p>{m.email}</p>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const b = inputs(e.currentTarget);
                      if (confirm("Änderung für " + m.name + " durchführen?"))
                        void call("admin", {
                          ...b,
                          email: m.email,
                          etag: m.etag,
                        });
                    }}
                  >
                    <label>
                      Aktion
                      <select name="action">
                        <option value="reset">Passwort zurücksetzen</option>
                        <option value="disable">Deaktivieren</option>
                        <option value="move">Familie ändern</option>
                        <option value="revokeMember">
                          Sitzungen widerrufen
                        </option>
                      </select>
                    </label>
                    <label>
                      Neues Passwort
                      <input name="password" type="password" />
                    </label>
                    <label>
                      Zielfamilie
                      <select name="family">
                        {[...new Set(members.map((m) => m.family))].map((f) => (
                          <option key={f}>{f}</option>
                        ))}
                        <option value="neu">Neue Familie</option>
                      </select>
                    </label>
                    <Button>Ausführen</Button>
                  </form>
                </details>
              ))}
            </article>
            <article>
              <h2>Redaktionelle Rezepte</h2>
              <Button
                onClick={() =>
                  editor({
                    kind: "editorial",
                    title: "Redaktioneller Entwurf",
                    initial: newRecipe(),
                  })
                }
              >
                Rezept anlegen
              </Button>
              <select
                aria-label="Redaktionelles Rezept bearbeiten"
                value=""
                onChange={(e) => {
                  const r = data.editorial.find((r) => r.id === e.target.value);
                  if (r)
                    editor({
                      kind: "editorial",
                      title: "Redaktion bearbeiten",
                      initial: r.data,
                      id: r.id,
                      etag: r.etag,
                    });
                }}
              >
                <option value="">Rezept bearbeiten oder freigeben</option>
                {data.editorial.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.data.title} · {r.data.status}
                  </option>
                ))}
              </select>
              <h3>Kategorien</h3>
              <Button
                onClick={() =>
                  editor({
                    kind: "categories",
                    title: "Kategorie anlegen",
                    initial: { name: "" },
                  })
                }
              >
                Kategorie ergänzen
              </Button>
              {data.categories.map((r) => (
                <button
                  className="chip"
                  key={r.id}
                  onClick={() =>
                    editor({
                      kind: "categories",
                      title: "Kategorie bearbeiten",
                      initial: r.data,
                      id: r.id,
                      etag: r.etag,
                    })
                  }
                >
                  {r.data.name}
                </button>
              ))}
            </article>
            <article>
              <h2>Sicherung der Familiendaten</h2>
              <p>
                Strukturierte Daten deiner Familie einschließlich referenzierter
                Fotos. Bestehende, abweichende Einträge stoppen den Import.
              </p>
              <Button
                onClick={() =>
                  void run(async () => {
                    const backup = await request<{ rows: { data: Fields }[] }>(
                      "backup",
                    );
                    const ids = new Set<string>();
                    for (const { data: r } of backup.rows) {
                      for (const p of [r.before, r.after])
                        if (typeof p === "string") ids.add(p);
                      if (
                        typeof r.image === "string" &&
                        r.image.startsWith("/api/photos/")
                      )
                        ids.add(r.image.slice(12));
                    }
                    const photos: Record<string, string> = {};
                    for (const id of ids) {
                      const res = await fetch("/api/photos/" + id);
                      if (!res.ok)
                        throw Error("Foto konnte nicht gesichert werden.");
                      const blob = await res.blob();
                      photos[id] = await new Promise<string>(
                        (resolve, reject) => {
                          const reader = new FileReader();
                          reader.onload = () => resolve(String(reader.result));
                          reader.onerror = reject;
                          reader.readAsDataURL(blob);
                        },
                      );
                    }
                    download(
                      "boxbande-sicherung.json",
                      JSON.stringify({ ...backup, photos }),
                    );
                  })
                }
              >
                Sicherung herunterladen
              </Button>
              <label>
                Sicherung auswählen
                <input
                  type="file"
                  accept=".json"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </label>
              <Button
                disabled={!file}
                onClick={() =>
                  void run(async () => {
                    const b = JSON.parse(await file!.text());
                    const payload = {
                      schemaVersion: b.schemaVersion,
                      family: b.family,
                      rows: b.rows,
                    };
                    await request("backup", { ...payload, apply: false });
                    for (const [id, url] of Object.entries(b.photos ?? {})) {
                      if (
                        typeof url !== "string" ||
                        !url.startsWith("data:image/webp;base64,")
                      )
                        throw Error("Ungültiges Foto.");
                      const blob = await (await fetch(url)).blob();
                      const res = await fetch("/api/photos/restore/" + id, {
                        method: "POST",
                        body: blob,
                      });
                      if (!res.ok) throw Error((await res.json()).error);
                    }
                    await request("backup", { ...payload, apply: true });
                    await refresh();
                  })
                }
              >
                Wiederherstellen
              </Button>
            </article>
            <article>
              <h2>Systemstatus</h2>
              <Button
                variant="outline"
                onClick={() =>
                  void run(async () =>
                    setUsage(
                      await request<{ bytes: number; count: number }>(
                        "admin?usage=1",
                      ),
                    ),
                  )
                }
              >
                Speicherbelegung ermitteln
              </Button>
              {usage && (
                <p>
                  {usage.count} Dateien ·{" "}
                  {(usage.bytes / 1048576).toLocaleString("de-DE", {
                    maximumFractionDigits: 2,
                  })}{" "}
                  MiB zum Abfragezeitpunkt
                </p>
              )}
              <p>
                Privater Speicher{" "}
                {members.length ? "erreichbar" : "wird geprüft"}.
              </p>
            </article>
          </>
        ) : (
          <>
            <article>
              <h2>Mein Konto</h2>
              <p>
                {user.name} · {user.email}
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const b = inputs(e.currentTarget);
                  if (
                    b.action === "deleteSelf" &&
                    !confirm("Persönliches Konto dauerhaft löschen?")
                  )
                    return;
                  void run(async () => {
                    await request("admin", b);
                    location.reload();
                  });
                }}
              >
                <label>
                  Aktuelles Passwort
                  <input type="password" required name="current" />
                </label>
                <label>
                  Aktion
                  <select name="action">
                    <option value="password">Passwort ändern</option>
                    <option value="revoke">Alle Sitzungen widerrufen</option>
                    <option value="deleteSelf">Konto löschen</option>
                  </select>
                </label>
                <label>
                  Neues Passwort
                  <input type="password" name="password" />
                </label>
                <Button>Änderung bestätigen</Button>
              </form>
              <Button
                variant="outline"
                onClick={() =>
                  void run(async () => {
                    await request("auth", { action: "logout" });
                    location.reload();
                  })
                }
              >
                Abmelden
              </Button>
            </article>
            <article>
              <h2>Künstliche Intelligenz</h2>
              {ai && (
                <>
                  <p>
                    {!ai.ready
                      ? "KI serverseitig deaktiviert."
                      : ai.configured
                        ? "Persönlicher Schlüssel hinterlegt."
                        : "Kein persönlicher Schlüssel hinterlegt."}
                  </p>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void run(async () => {
                        await request("ai", {
                          action: "save",
                          settings: ai.settings,
                          key,
                          etag: ai.etag,
                        });
                        token("");
                      });
                    }}
                  >
                    <label>
                      Anbieter
                      <select>
                        <option>OpenRouter</option>
                      </select>
                    </label>
                    <label>
                      API-Key eingeben oder ersetzen
                      <input
                        type="password"
                        autoComplete="off"
                        value={key}
                        onChange={(e) => token(e.target.value)}
                      />
                    </label>
                    <label>
                      Modell-ID
                      <input
                        required
                        value={ai.settings.model}
                        onChange={(e) =>
                          setAI({
                            ...ai,
                            settings: { ...ai.settings, model: e.target.value },
                          })
                        }
                      />
                    </label>
                    <label>
                      Monatslimit in EUR (leer für unbegrenzt)
                      <input
                        type="number"
                        step=".01"
                        min="0"
                        value={ai.settings.budget ?? ""}
                        onChange={(e) =>
                          setAI({
                            ...ai,
                            settings: {
                              ...ai.settings,
                              budget:
                                e.target.value === ""
                                  ? null
                                  : Number(e.target.value),
                            },
                          })
                        }
                      />
                    </label>
                    <label>
                      Budgetkurs in EUR pro USD
                      <input
                        type="number"
                        step=".0001"
                        min=".0001"
                        value={ai.settings.eurPerUsd}
                        onChange={(e) =>
                          setAI({
                            ...ai,
                            settings: {
                              ...ai.settings,
                              eurPerUsd: Number(e.target.value),
                            },
                          })
                        }
                      />
                    </label>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={ai.settings.enabled}
                        onChange={(e) =>
                          setAI({
                            ...ai,
                            settings: {
                              ...ai.settings,
                              enabled: e.target.checked,
                            },
                          })
                        }
                      />
                      KI aktivieren
                    </label>
                    <Button disabled={!ai.ready}>
                      Einstellungen speichern
                    </Button>
                  </form>
                  <div className="actions">
                    <Button
                      disabled={!ai.configured || !ai.ready}
                      onClick={() => void call("ai", { action: "test" })}
                    >
                      Verbindung testen
                    </Button>
                    <Button
                      disabled={!ai.configured}
                      variant="outline"
                      onClick={() =>
                        void call("ai", { action: "delete", etag: ai.etag })
                      }
                    >
                      Schlüssel löschen
                    </Button>
                  </div>
                  {ai.ready && ai.configured && ai.settings.enabled && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const form = new FormData(e.currentTarget);
                        const photos = [
                          ...new Set(
                            form.getAll("photo").map(String).filter(Boolean),
                          ),
                        ];
                        void run(async () => {
                          const r = await request<{
                            titel: string;
                            vorschlaege: string[];
                          }>("ai", {
                            action: "generate",
                            childId,
                            feature,
                            foods: String(form.get("foods"))
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean),
                            photos,
                            consent: form.get("consent") === "on",
                          });
                          setResult([r.titel, ...r.vorschlaege].join("\n"));
                        });
                      }}
                    >
                      <label>
                        Funktion
                        <select
                          value={feature}
                          onChange={(e) => selectFeature(e.target.value)}
                        >
                          {[
                            "Rezept generieren",
                            "Rezeptvarianten",
                            "Lebensmittel analysieren",
                            "Brotdosenfoto analysieren",
                            "Fotos vergleichen",
                            "Alternative Zutaten",
                            "Wochenplanung ergänzen",
                          ].map((f) => (
                            <option key={f}>{f}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Zutaten (ohne Namen oder persönliche Angaben)
                        <input name="foods" />
                      </label>
                      {/foto/i.test(feature) && (
                        <>
                          <label>
                            Fotos auswählen
                            <select name="photo" multiple required>
                              {data.lunchboxes.flatMap((r) =>
                                [r.data.before, r.data.after].map(
                                  (id, i) =>
                                    id && (
                                      <option key={r.id + i} value={id}>
                                        {r.data.date} ·{" "}
                                        {i ? "Nachmittag" : "Morgen"}
                                      </option>
                                    ),
                                ),
                              )}
                            </select>
                          </label>
                          <label className="check">
                            <input type="checkbox" required name="consent" />
                            Ausgewählte Fotos an OpenRouter und den
                            Modellanbieter übertragen.
                          </label>
                        </>
                      )}
                      <Button>KI ausdrücklich ausführen</Button>
                    </form>
                  )}
                  {result && (
                    <>
                      <label>
                        Zutaten und Allergene manuell prüfen, Ergebnis
                        korrigieren
                        <textarea
                          value={result}
                          onChange={(e) => setResult(e.target.value)}
                        />
                      </label>
                      <Button
                        onClick={() =>
                          editor({
                            kind: "recipes",
                            title: "Vorschlag bearbeiten",
                            initial: {
                              ...newRecipe(),
                              title: result.split("\n")[0],
                              steps: result.split("\n").slice(1),
                            },
                          })
                        }
                      >
                        Als privates Rezept bearbeiten
                      </Button>
                    </>
                  )}
                  <h3>Nutzung in diesem Monat</h3>
                  {!ai.events.length && <p>Keine KI-Anfragen.</p>}
                  {ai.events.map((e) => (
                    <p key={e.id}>
                      {new Date(e.date).toLocaleDateString("de-DE", {
                        timeZone: "Europe/Berlin",
                      })}{" "}
                      · {e.provider} · {e.model} · {e.feature} · {e.status} ·{" "}
                      {e.tokens ?? "–"} Token · gemeldet {e.actualUSD ?? "–"}{" "}
                      USD · geschätzte Obergrenze {e.estimate ?? "–"} EUR
                    </p>
                  ))}
                </>
              )}
            </article>
            <article>
              <h2>Auf dem Smartphone installieren</h2>
              <p>
                iPhone: In Safari „Teilen“ und „Zum Home-Bildschirm“ wählen.
                Android: Im Chrome-Menü „App installieren“ oder „Zum
                Startbildschirm hinzufügen“ wählen.
              </p>
            </article>
          </>
        )}
      </fieldset>
    </section>
  );
}
