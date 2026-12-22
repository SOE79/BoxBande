"use client";
import BoxGallery, { type BoxIdea } from "./box-gallery";
import Compartments from "./compartments";
import { useEffect, useState, useRef } from "react";
import {
  House,
  BookOpen,
  Lightbulb,
  CalendarDays,
  Menu,
  ShoppingBasket,
  ChartColumn,
  Users,
  Settings,
  Shield,
  LogOut,
  Plus,
  Clock,
  Heart,
  Camera,
  ArrowRight,
  Lock,
  Leaf,
} from "lucide-react";
import { Button } from "./ui/button";
import { request, download } from "./client";
import { Editor, blankChild, blankFood, type Fields } from "./editor";
import {
  type Data,
  type Child,
  type Row,
  type Recipe,
  type Kind,
  type Plan,
  type Lunch,
  today,
  monday,
  shift,
  german,
  ratings,
} from "@/lib/model";
import { rank, aggregate, allowed } from "@/lib/planning";
import seeds from "@/lib/seeds.json";
import Account from "./account";
import Stats from "./stats";
export type Profile = {
  id: string;
  name: string;
  email: string;
  role: string;
  family: string;
  active: boolean;
};
const tabs = [
  "Heute",
  "Tagebuch",
  "Ideen",
  "Woche",
  "Mehr",
  "Einkaufsliste",
  "Auswertung",
  "Familie",
  "Einstellungen",
  "Administration",
] as const;
type Tab = (typeof tabs)[number];
const icons = [
  House,
  BookOpen,
  Lightbulb,
  CalendarDays,
  Menu,
  ShoppingBasket,
  ChartColumn,
  Users,
  Settings,
  Shield,
];
type Editing = {
  kind: Kind;
  title: string;
  initial: Fields;
  photoFirst?: boolean;
  id?: string;
  etag?: string;
};
const empty: Data = {
  children: [],
  recipes: [],
  editorial: [],
  lunchboxes: [],
  plans: [],
  shopping: [],
  categories: [],
};
export default function Workspace({ user }: { user: Profile }) {
  const [ideaView, setIdeaView] = useState("Brotdosen");
  const [template, setTemplate] = useState<BoxIdea>();
  const [data, setData] = useState<Data>(empty),
    [tab, nav] = useState<Tab>("Heute"),
    [kid, choose] = useState(""),
    day = today(),
    [week, setWeek] = useState(monday(today())),
    [editor, edit] = useState<Editing | null>(null),
    [detail, show] = useState<Row<Recipe> | null>(null),
    [message, msg] = useState(""),
    [busy, wait] = useState(true),
    [search, find] = useState(""),
    [category, filter] = useState(""),
    [pantry, pan] = useState(""),
    [quick, setQuick] = useState(false),
    [diaryDate, setFilterDate] = useState(""),
    [calendar, setCal] = useState(false),
    [allKids, all] = useState(false);
  const pref = useRef<string | undefined>(undefined);
  async function refresh() {
    const r = await request<{ data: Data }>("data");
    setData(r.data);
    choose((k) =>
      r.data.children.some((c) => c.id === k)
        ? k
        : (r.data.children[0]?.id ?? ""),
    );
  }
  useEffect(() => {
    Promise.all([
      refresh(),
      request<{ childId: string; etag?: string }>("preferences"),
    ])
      .then(([, v]) => {
        pref.current = v.etag;
        if (v.childId) choose(v.childId);
      })
      .catch((e) => msg(e.message))
      .finally(() => wait(false));
  }, []);
  const child = data.children.find((c) => c.id === kid),
    recipes = [
      ...data.recipes,
      ...data.editorial.filter((r) => r.data.status === "Freigegeben"),
    ],
    history = data.lunchboxes
      .filter((l) => l.data.childId === kid)
      .sort((a, b) => b.data.date.localeCompare(a.data.date)),
    days = Array.from({ length: 5 }, (_, i) => shift(week, i)),
    plans = data.plans.filter(
      (p) => p.data.childId === kid && days.includes(p.data.date),
    ),
    now = history.find((l) => l.data.date === day),
    planned = data.plans.find(
      (p) => p.data.childId === kid && p.data.date === day,
    );
  const stock = pantry
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const ranked = child
    ? rank(
        child.data,
        recipes,
        history.map((l) => l.data),
        history.slice(0, 4).map((l) => l.data.recipeId ?? ""),
        stock,
        [],
      )
    : recipes;
  const next = ranked[0];
  function go(t: Tab) {
    nav(t);
    if (t === "Ideen") setIdeaView("Brotdosen");
    msg("");
    show(null);
    setQuick(false);
  }
  async function action(work: () => Promise<void>) {
    wait(true);
    msg("");
    try {
      await work();
      await refresh();
    } catch (e) {
      msg((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const write = (kind: Kind, id: string, data: Fields, etag?: string) =>
    request("data", { action: "save", kind, id, data, etag });
  const remove = (kind: Kind, r: { id: string; etag: string }) => {
    if (confirm("Eintrag wirklich löschen?"))
      void action(async () => {
        await request("data", {
          action: "delete",
          kind,
          id: r.id,
          etag: r.etag,
        });
      });
  };
  function change(
    kind: Kind,
    title: string,
    r: { id: string; etag: string; data: Fields },
  ) {
    edit({ kind, title, initial: r.data, id: r.id, etag: r.etag });
  }
  function needKid() {
    if (child) return true;
    go("Familie");
    edit({
      kind: "children",
      title: "Kinderprofil anlegen",
      initial: { ...blankChild },
    });
    return false;
  }
  function lunch(r?: Row<Recipe>, source?: Lunch, photoFirst = false) {
    if (!needKid()) return;
    show(null);
    edit({
      kind: "lunchboxes",
      title: photoFirst ? "Foto aufnehmen" : "Brotdose packen",
      photoFirst,
      initial: source
        ? { ...source, date: day, feedback: {}, before: null, after: null }
        : {
            childId: kid,
            date: day,
            title: r?.data.title ?? "",
            ingredients: r?.data.ingredients ?? [{ ...blankFood }],
            minutes: r?.data.minutes ?? 5,
            favorite: false,
            before: null,
            after: null,
            feedback: {},
            ...(r ? { recipeId: r.id } : {}),
          },
    });
  }
  function packIdea(
    ingredients: import("@/lib/model").Ingredient[],
    title = ingredients.length + "-Fächer-Dose",
    minutes = ingredients.length,
  ) {
    lunch(undefined, {
      childId: kid,
      date: day,
      title,
      ingredients,
      minutes,
      favorite: false,
      before: null,
      after: null,
      feedback: {},
    });
  }
  async function planWeek(children: Row<Child>[], copy = false) {
    if (!children.length) {
      needKid();
      return;
    }
    await action(async () => {
      const recent = new Map<string, string[]>();
      for (const date of days) {
        const shared: string[] = [];
        for (const c of children) {
          const old = data.plans.find(
            (p) => p.data.childId === c.id && p.data.date === date,
          );
          if (old?.data.locked) {
            shared.push(...old.data.ingredients.map((i) => i.name));
            continue;
          }
          const previous = data.plans.find(
            (p) => p.data.childId === c.id && p.data.date === shift(date, -7),
          );
          let value: Plan;
          if (copy) {
            if (
              !previous ||
              !allowed(c.data, {
                ingredients: previous.data.ingredients,
                allergens:
                  recipes.find((r) => r.id === previous.data.recipeId)?.data
                    .allergens ?? [],
              })
            )
              continue;
            value = { ...previous.data, date, locked: false };
          } else {
            const used = recent.get(c.id) ?? [];
            const r = rank(
              c.data,
              recipes,
              data.lunchboxes
                .filter((l) => l.data.childId === c.id)
                .map((l) => l.data),
              used,
              stock,
              shared,
            )[0];
            if (!r) throw Error("Keine passende Idee für " + c.data.name + ".");
            value = {
              childId: c.id,
              date,
              recipeId: r.id,
              title: r.data.title,
              ingredients: r.data.ingredients,
              minutes: r.data.minutes,
              locked: false,
            };
            recent.set(c.id, [...used, r.id]);
          }
          await write(
            "plans",
            old?.id ?? (await stable(c.id + "|" + date)),
            value,
            old?.etag,
          );
          shared.push(...value.ingredients.map((i) => i.name));
        }
      }
    });
  }
  async function shopping() {
    await action(async () => {
      const planned = data.plans.filter((p) => days.includes(p.data.date));
      const old = data.shopping.filter(
        (i) => i.data.week === week && i.data.source === "Plan",
      );
      const keep = new Set<string>();
      for (const i of aggregate(planned.flatMap((p) => p.data.ingredients))) {
        const id = await stable(
          week + "|" + i.name.toLowerCase() + "|" + i.unit,
        );
        const exists = old.find((o) => o.id === id);
        await write(
          "shopping",
          id,
          {
            ...i,
            week,
            source: "Plan",
            checked: exists?.data.checked ?? false,
            available: exists?.data.available ?? false,
          },
          exists?.etag,
        );
        keep.add(id);
      }
      for (const r of old.filter((o) => !keep.has(o.id)))
        await request("data", {
          action: "delete",
          kind: "shopping",
          id: r.id,
          etag: r.etag,
        });
      nav("Einkaufsliste");
    });
  }

  function tile(r: Row<Recipe>) {
    return (
      <button className="recipe" key={r.id} onClick={() => show(r)}>
        <img alt="" src={r.data.image} />
        <div>
          <small>
            <Clock size={15} />
            {r.data.minutes} Min.
          </small>
          <h3>{r.data.title}</h3>
        </div>
      </button>
    );
  }
  function button(text: string, fn: () => void, Icon = ArrowRight) {
    return (
      <Button variant="outline" onClick={fn}>
        <Icon size={17} />
        {text}
      </Button>
    );
  }
  const chooser = (
    <select
      aria-label="Kind auswählen"
      value={kid}
      onChange={(e) => {
        const id = e.target.value;
        setTemplate(undefined);
        choose(id);
        void request<{ etag: string }>("preferences", {
          childId: id,
          etag: pref.current,
        })
          .then((v) => {
            pref.current = v.etag;
          })
          .catch((x) => msg(x.message));
      }}
    >
      {data.children.length === 0 && <option>Kein Kinderprofil</option>}
      {data.children.map((c) => (
        <option key={c.id} value={c.id}>
          {c.data.name}
        </option>
      ))}
    </select>
  );
  const navButton = (t: Tab) => {
    const Icon = icons[tabs.indexOf(t)];
    return (
      <button
        className={tab === t ? "active" : ""}
        key={t}
        onClick={() => go(t)}
      >
        <Icon size={20} />
        {t}
      </button>
    );
  };
  return (
    <div className="shell">
      <aside>
        <div className="brand">
          <img src="/logo.svg" width="40" alt="" />
          BoxBande
        </div>
        <nav>
          {tabs
            .filter(
              (t) =>
                t !== "Mehr" &&
                (t !== "Administration" || user.role === "Administrator"),
            )
            .map(navButton)}
        </nav>
        <div className="who">
          <b>{user.name}</b>
          <small>{user.role}</small>
        </div>
      </aside>
      <main className="content">
        <header className="top">
          <div>
            <small>
              {tab === "Heute"
                ? new Intl.DateTimeFormat("de-DE", {
                    dateStyle: "full",
                    timeZone: "Europe/Berlin",
                  }).format(new Date())
                : "BoxBande"}
            </small>
            <h1>{tab === "Heute" ? "Hallo, " + user.name : tab}</h1>
          </div>
          {chooser}
        </header>
        {message && (
          <div className="notice" role="alert">
            {message}{" "}
            <button onClick={() => void action(refresh)}>Neu laden</button>
          </div>
        )}
        {busy && <p role="status">Bitte warten …</p>}
        {tab === "Heute" && (
          <>
            <section className="hero">
              <div>
                <small>
                  <Leaf size={16} /> Heute in der Dose
                </small>
                <h2>
                  {now?.data.title ??
                    planned?.data.title ??
                    "Was packen wir heute ein?"}
                </h2>
                <p>
                  {(now ?? planned)?.data.ingredients
                    .map((i) => i.name)
                    .join(" · ") ??
                    "Wähle eine Idee oder stelle deine eigene Brotdose zusammen."}
                </p>
                {(now ?? planned) && (
                  <p>{(now ?? planned)!.data.minutes} Minuten</p>
                )}
                <Button
                  onClick={() =>
                    now
                      ? change("lunchboxes", "Rückmeldung erfassen", now)
                      : planned
                        ? lunch(undefined, {
                            ...planned.data,
                            favorite: false,
                            before: null,
                            after: null,
                            feedback: {},
                          })
                        : lunch()
                  }
                >
                  {now
                    ? "Rückmeldung erfassen"
                    : planned
                      ? "Geplante Dose packen"
                      : "Neue Brotdose"}
                  <ArrowRight size={17} />
                </Button>
              </div>
              <img
                src={
                  now?.data.before
                    ? "/api/photos/" + now.data.before
                    : (recipes.find(
                        (r) => r.id === (now ?? planned)?.data.recipeId,
                      )?.data.image ?? "/art/idee-1.webp")
                }
                alt="Brotdose"
              />
            </section>
            <h2>Schnellaktionen</h2>
            <div className="actions">
              {button(
                "Nur 3 Minuten Zeit",
                () => {
                  go("Ideen");
                  setIdeaView("Rezepte");
                  setQuick(true);
                },
                Clock,
              )}
              {button(
                "Vorhandene Zutaten",
                () => {
                  go("Ideen");
                  setIdeaView("Rezepte");
                  requestAnimationFrame(() =>
                    document.getElementById("vorrat")?.focus(),
                  );
                },
                ShoppingBasket,
              )}
              {button(
                "Favorit wiederholen",
                () => {
                  const fav = history.find(
                    (l) =>
                      l.data.favorite &&
                      (!child ||
                        allowed(child.data, {
                          ingredients: l.data.ingredients,
                          allergens:
                            recipes.find((r) => r.id === l.data.recipeId)?.data
                              .allergens ?? [],
                        })),
                  );
                  if (fav) lunch(undefined, fav.data);
                  else
                    msg(
                      "Markiere zuerst eine passende Brotdose im Tagebuch als Favorit.",
                    );
                },
                Heart,
              )}
              {button(
                "Für alle Kinder planen",
                () => {
                  go("Woche");
                  void planWeek(data.children);
                },
                Users,
              )}
              {button(
                "Foto aufnehmen",
                () =>
                  now
                    ? edit({
                        kind: "lunchboxes",
                        title: "Foto aufnehmen",
                        initial: now.data,
                        id: now.id,
                        etag: now.etag,
                        photoFirst: true,
                      })
                    : lunch(undefined, undefined, true),
                Camera,
              )}
            </div>
            <div className="sectionhead">
              <h2>Deine Woche</h2>
              {button("Wochenplan", () => go("Woche"))}
            </div>
            <div className="weekstrip">
              {days.map((d) => (
                <button
                  key={d}
                  onClick={() => {
                    setWeek(monday(d));
                    go("Woche");
                  }}
                >
                  <small>{weekday(d)}</small>
                  <b>{d.slice(-2)}</b>
                  <span>
                    {plans.some((p) => p.data.date === d) ? "Geplant" : "Frei"}
                  </span>
                </button>
              ))}
            </div>
            {next && (
              <>
                <h2>Idee für morgen</h2>
                {tile(next)}
              </>
            )}
          </>
        )}
        {tab === "Familie" && (
          <>
            {button(
              "Kinderprofil anlegen",
              () =>
                edit({
                  kind: "children",
                  title: "Kinderprofil anlegen",
                  initial: blankChild,
                }),
              Plus,
            )}
            <div className="gridcards">
              {data.children.map((c) => (
                <article key={c.id}>
                  <span className="avatar">
                    {
                      { Fuchs: "🦊", Hase: "🐰", Igel: "🦔", Bär: "🐻" }[
                        c.data.avatar
                      ]
                    }
                  </span>
                  <h2>{c.data.name}</h2>
                  <p>
                    {c.data.place} · {c.data.slots} Fächer
                  </p>
                  {button("Bearbeiten", () =>
                    change("children", "Kinderprofil bearbeiten", c),
                  )}
                  {button("Löschen", () => remove("children", c))}
                </article>
              ))}
            </div>
          </>
        )}
        {tab === "Ideen" && (
          <>
            <div
              className="idea-tabs"
              role="group"
              aria-label="Ideen auswählen"
            >
              {["Brotdosen", "Rezepte", "Fächerplaner"].map((view) => (
                <button
                  key={view}
                  aria-pressed={ideaView === view}
                  onClick={() => {
                    setTemplate(undefined);
                    setIdeaView(view);
                  }}
                >
                  {view}
                </button>
              ))}
            </div>
            {ideaView === "Brotdosen" && (
              <BoxGallery
                key={kid}
                child={child?.data}
                customize={(b) => {
                  setTemplate(b);
                  setIdeaView("Fächerplaner");
                  window.scrollTo(0, 0);
                }}
                pack={packIdea}
              />
            )}
            {ideaView === "Fächerplaner" && (
              <Compartments
                key={kid + ":" + child?.data.slots + ":" + template?.id}
                child={child?.data}
                initialSlots={template?.slots}
                pack={packIdea}
              />
            )}
            {ideaView === "Rezepte" && (
              <>
                <div className="filters">
                  <label>
                    Rezept suchen
                    <input
                      value={search}
                      onChange={(e) => find(e.target.value)}
                    />
                  </label>
                  <label>
                    Kategorie
                    <select
                      value={category}
                      onChange={(e) => filter(e.target.value)}
                    >
                      <option value="">Alle Kategorien</option>
                      {[
                        ...new Set([
                          ...recipes.flatMap((r) => r.data.categories),
                          ...data.categories.map((r) => r.data.name),
                        ]),
                      ].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Vorhandene Zutaten
                    <input
                      id="vorrat"
                      placeholder="Gurke, Apfel"
                      value={pantry}
                      onChange={(e) => pan(e.target.value)}
                    />
                  </label>
                </div>
                <div className="actions">
                  {button(
                    quick ? "Alle Zeiten" : "Bis 3 Minuten",
                    () => setQuick(!quick),
                    Clock,
                  )}
                  {button(
                    "Eigenes Rezept",
                    () =>
                      edit({
                        kind: "recipes",
                        title: "Privates Rezept",
                        initial: newRecipe(),
                      }),
                    Plus,
                  )}
                </div>
                <div className="gridcards">
                  {ranked
                    .filter(
                      (r) =>
                        (!quick || r.data.minutes <= 3) &&
                        (!category || r.data.categories.includes(category)) &&
                        r.data.title
                          .toLowerCase()
                          .includes(search.toLowerCase()),
                    )
                    .map(tile)}
                </div>
              </>
            )}
          </>
        )}
        {tab === "Tagebuch" && (
          <>
            <div className="actions">
              {button("Neue Brotdose", () => lunch(), Plus)}
              {button(
                calendar ? "Listenansicht" : "Kalenderansicht",
                () => setCal(!calendar),
                CalendarDays,
              )}
              <label>
                Datum filtern
                <input
                  type="date"
                  value={diaryDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                />
              </label>
            </div>
            {calendar && (
              <Month
                day={diaryDate || day}
                entries={history.map((h) => h.data.date)}
                choose={setFilterDate}
              />
            )}
            <div className="gridcards">
              {history
                .filter((r) => !diaryDate || r.data.date === diaryDate)
                .map((r) => (
                  <article key={r.id}>
                    <div className="pair">
                      {[r.data.before, r.data.after].map(
                        (id, i) =>
                          id && (
                            <figure key={i}>
                              <img
                                src={"/api/photos/" + id}
                                alt={i ? "Nachmittags" : "Morgens"}
                              />
                              <figcaption>
                                {i ? "Nachmittags" : "Morgens"}
                              </figcaption>
                            </figure>
                          ),
                      )}
                    </div>
                    <small>{german(r.data.date)}</small>
                    <h3>{r.data.title}</h3>
                    {r.data.ingredients.map((i, n) => (
                      <label key={n}>
                        {i.compartment && i.compartment + " · "}
                        {i.name}
                        <select
                          disabled={busy}
                          value={r.data.feedback[i.name] ?? "Unbekannt"}
                          onChange={(e) =>
                            void action(async () => {
                              await write(
                                "lunchboxes",
                                r.id,
                                {
                                  ...r.data,
                                  feedback: {
                                    ...r.data.feedback,
                                    [i.name]: e.target.value,
                                  },
                                },
                                r.etag,
                              );
                            })
                          }
                        >
                          {ratings.map((v) => (
                            <option key={v}>{v}</option>
                          ))}
                        </select>
                      </label>
                    ))}
                    <div className="actions">
                      {button("Bearbeiten", () =>
                        change("lunchboxes", "Brotdose bearbeiten", r),
                      )}
                      {button("Kopieren", () => lunch(undefined, r.data))}
                      {button(
                        r.data.favorite ? "Favorit entfernen" : "Favorit",
                        () =>
                          void action(async () => {
                            await write(
                              "lunchboxes",
                              r.id,
                              { ...r.data, favorite: !r.data.favorite },
                              r.etag,
                            );
                          }),
                        Heart,
                      )}
                      {button("Löschen", () => remove("lunchboxes", r))}
                    </div>
                  </article>
                ))}
            </div>
            {!history.length && (
              <p>Noch keine Brotdose für dieses Kind eingetragen.</p>
            )}
          </>
        )}
        {(tab === "Woche" || tab === "Einkaufsliste") && (
          <div className="filters">
            <label>
              Woche ab Montag
              <input
                type="date"
                value={week}
                onChange={(e) =>
                  e.target.value && setWeek(monday(e.target.value))
                }
              />
            </label>
          </div>
        )}
        {tab === "Woche" && (
          <>
            <label>
              Vorhandene Zutaten
              <input
                value={pantry}
                onChange={(e) => pan(e.target.value)}
                placeholder="Apfel, Gurke"
              />
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={allKids}
                onChange={(e) => all(e.target.checked)}
              />
              Alle Kinder planen
            </label>
            <div className="actions">
              {button(
                "Woche planen",
                () =>
                  void planWeek(allKids ? data.children : child ? [child] : []),
                CalendarDays,
              )}
              {button(
                "Vorwoche kopieren",
                () =>
                  void planWeek(
                    allKids ? data.children : child ? [child] : [],
                    true,
                  ),
              )}
              {button(
                "Einkaufsliste erstellen",
                () => void shopping(),
                ShoppingBasket,
              )}
            </div>
            {days.map((d) => {
              const r = plans.find((p) => p.data.date === d);
              return (
                <article key={d}>
                  <small>
                    {weekday(d)} · {german(d)}
                  </small>
                  <h3>{r?.data.title ?? "Noch offen"}</h3>
                  <div className="actions">
                    {r && !r.data.locked && (
                      <select
                        aria-label={"Tag tauschen " + d}
                        value=""
                        onChange={(e) => {
                          const other = plans.find(
                            (p) => p.id === e.target.value,
                          );
                          if (other)
                            void action(async () => {
                              await request("data", {
                                action: "swap",
                                first: r.id,
                                second: other.id,
                                oneTag: r.etag,
                                twoTag: other.etag,
                                childId: kid,
                                date: d,
                              });
                            });
                        }}
                      >
                        <option value="">Tag tauschen mit …</option>
                        {plans
                          .filter((p) => p.id !== r.id && !p.data.locked)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {weekday(p.data.date)} · {p.data.title}
                            </option>
                          ))}
                      </select>
                    )}
                    {r && (
                      <>
                        {button("Zutaten bearbeiten", () =>
                          change("plans", "Tag bearbeiten", r),
                        )}
                        {button(
                          r.data.locked ? "Entsperren" : "Sperren",
                          () =>
                            void action(async () => {
                              await write(
                                "plans",
                                r.id,
                                { ...r.data, locked: !r.data.locked },
                                r.etag,
                              );
                            }),
                          Lock,
                        )}
                      </>
                    )}
                    <select
                      aria-label={"Rezept für " + d}
                      disabled={r?.data.locked}
                      value=""
                      onChange={(e) => {
                        const rec = ranked.find((x) => x.id === e.target.value);
                        if (rec && needKid())
                          void action(async () => {
                            await write(
                              "plans",
                              r?.id ?? (await stable(kid + "|" + d)),
                              {
                                childId: kid,
                                date: d,
                                recipeId: rec.id,
                                title: rec.data.title,
                                ingredients: rec.data.ingredients,
                                minutes: rec.data.minutes,
                                locked: false,
                              },
                              r?.etag,
                            );
                          });
                      }}
                    >
                      <option value="">Rezept auswählen</option>
                      {ranked.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.data.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </article>
              );
            })}
          </>
        )}
        {tab === "Einkaufsliste" && (
          <>
            <div className="actions">
              {button("Aus Plan aktualisieren", () => void shopping())}
              {button(
                "Artikel ergänzen",
                () =>
                  edit({
                    kind: "shopping",
                    title: "Artikel ergänzen",
                    initial: {
                      ...blankFood,
                      week,
                      source: "manuell",
                      checked: false,
                      available: false,
                    },
                  }),
                Plus,
              )}
              {button(
                "Text kopieren",
                () =>
                  void navigator.clipboard
                    .writeText(
                      data.shopping
                        .filter((x) => x.data.week === week)
                        .map(
                          (x) =>
                            (x.data.checked ? "✓ " : "□ ") +
                            x.data.amount +
                            " " +
                            x.data.unit +
                            " " +
                            x.data.name,
                        )
                        .join("\n"),
                    )
                    .then(
                      () => msg("Liste kopiert."),
                      () => msg("Kopieren fehlgeschlagen."),
                    ),
              )}
              {button("Drucken", () => window.print())}
            </div>
            {data.shopping
              .filter((s) => s.data.week === week)
              .sort((a, b) => a.data.group.localeCompare(b.data.group))
              .map((s) => (
                <article className="shop" key={s.id}>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={s.data.checked}
                      onChange={() =>
                        void action(async () => {
                          await write(
                            "shopping",
                            s.id,
                            { ...s.data, checked: !s.data.checked },
                            s.etag,
                          );
                        })
                      }
                    />
                    {s.data.amount} {s.data.unit} {s.data.name}
                  </label>
                  <small>
                    {s.data.group}
                    {s.data.available ? " · Vorhanden" : ""}
                  </small>
                  {button("Bearbeiten", () =>
                    change("shopping", "Artikel bearbeiten", s),
                  )}
                  {button("Entfernen", () => remove("shopping", s))}
                </article>
              ))}
          </>
        )}
        {tab === "Auswertung" && <Stats entries={history.map((h) => h.data)} />}
        {tab === "Mehr" && (
          <div className="more">
            {tabs
              .slice(5)
              .filter(
                (t) => t !== "Administration" || user.role === "Administrator",
              )
              .map(navButton)}
            {button(
              "Abmelden",
              () =>
                void request("auth", { action: "logout" })
                  .then(() => location.reload())
                  .catch((e) => msg(e.message)),
              LogOut,
            )}
          </div>
        )}
        {(tab === "Einstellungen" || tab === "Administration") && (
          <Account
            childId={kid}
            admin={tab === "Administration"}
            user={user}
            data={data}
            editor={edit}
            refresh={refresh}
          />
        )}
      </main>
      <nav className="bottom">{tabs.slice(0, 5).map(navButton)}</nav>
      {editor && (
        <Editor
          {...editor}
          close={() => edit(null)}
          save={async (v) => {
            await write(
              editor.kind,
              editor.id ?? crypto.randomUUID(),
              v,
              editor.etag,
            );
            await refresh();
          }}
        />
      )}
      {detail && (
        <div className="veil">
          <section className="dialog">
            <button className="chip" onClick={() => show(null)}>
              Schließen
            </button>
            <img className="cover" src={detail.data.image} alt="Rezeptmotiv" />
            <h2>{detail.data.title}</h2>
            <p>{detail.data.description}</p>
            <small>{detail.data.minutes} Minuten</small>
            <ul>
              {detail.data.ingredients.map((i, n) => (
                <li key={n}>
                  {i.amount} {i.unit} {i.name}
                </li>
              ))}
            </ul>
            <ol>
              {detail.data.steps.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
            <p>{detail.data.evening}</p>
            <p>
              {detail.data.slots} {detail.data.transport}
            </p>
            <p>
              Allergene: {detail.data.allergens.join(", ") || "keine Angaben"}.{" "}
              {!detail.data.checked && "Zutaten und Verpackung manuell prüfen."}
            </p>
            <p>{detail.data.swaps.join(" ")}</p>
            <div className="actions">
              {button("Brotdose packen", () => lunch(detail))}
              {data.recipes.some((r) => r.id === detail.id) && (
                <>
                  {button("Bearbeiten", () => {
                    change("recipes", "Rezept bearbeiten", detail);
                    show(null);
                  })}
                  {button("Löschen", () => {
                    remove("recipes", detail);
                    show(null);
                  })}
                </>
              )}
              {detail.data.status === "Freigegeben" &&
                data.editorial.some((r) => r.id === detail.id) && (
                  <>
                    {button("JSON exportieren", () =>
                      download(
                        "rezept.json",
                        JSON.stringify(detail.data, null, 2),
                      ),
                    )}
                    {button("Markdown exportieren", () =>
                      download(
                        "rezept.md",
                        "# " +
                          detail.data.title +
                          "\n\n" +
                          detail.data.description +
                          "\n\n" +
                          detail.data.ingredients
                            .map(
                              (i) =>
                                "- " + i.amount + " " + i.unit + " " + i.name,
                            )
                            .join("\n") +
                          "\n\n" +
                          detail.data.steps.join("\n") +
                          "\n\n" +
                          detail.data.caption +
                          "\n" +
                          detail.data.hashtags.join(" "),
                        "text/markdown",
                      ),
                    )}
                  </>
                )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
export function newRecipe() {
  return {
    ...seeds[0].data,
    title: "",
    description: "",
    ingredients: [{ ...blankFood }],
    steps: [],
    categories: [],
    tags: [],
    swaps: [],
    allergens: [],
    prompt: "",
    status: "Entwurf",
  };
}
async function stable(s: string) {
  const bytes = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
  );
  const h = Array.from(bytes, (x) => x.toString(16).padStart(2, "0")).join("");
  return (
    h.slice(0, 8) +
    "-" +
    h.slice(8, 12) +
    "-4" +
    h.slice(13, 16) +
    "-a" +
    h.slice(17, 20) +
    "-" +
    h.slice(20, 32)
  );
}
const weekday = (d: string) =>
  new Intl.DateTimeFormat("de-DE", {
    weekday: "short",
    timeZone: "Europe/Berlin",
  }).format(new Date(d + "T12:00Z"));
function Month({
  day,
  entries,
  choose,
}: {
  day: string;
  entries: string[];
  choose: (d: string) => void;
}) {
  const first = day.slice(0, 7) + "-01";
  return (
    <div className="month">
      {Array.from({ length: 42 }, (_, i) => shift(monday(first), i)).map(
        (d) => (
          <button
            key={d}
            className={entries.includes(d) ? "marked" : ""}
            onClick={() => choose(d)}
          >
            {d.slice(-2)}
            {entries.includes(d) ? " •" : ""}
          </button>
        ),
      )}
    </div>
  );
}
