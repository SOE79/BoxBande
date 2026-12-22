import { describe, it, expect, vi, beforeEach } from "vitest";
import { randomBytes, randomUUID } from "node:crypto";
import { reset } from "./blob";
const jar = vi.hoisted(() => new Map<string, { value: string }>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (k: string) => jar.get(k),
    set: (k: string, value: string) => jar.set(k, { value }),
    delete: (k: string) => jar.delete(k),
  }),
}));
import {
  setup,
  login,
  logout,
  identity,
  boot,
  deny,
  type User,
  makeUser,
  sameOrigin,
  limit,
} from "@/lib/auth";
import { db, update } from "@/lib/storage";
import { recipe, child, monday, type Child } from "@/lib/model";
import seeds from "@/lib/seeds.json";
import { allowed, aggregate, rank } from "@/lib/planning";
import { encrypt, decrypt, reserve, type Usage } from "@/lib/ai";
import { snapshot, mutate } from "@/lib/records";
import { GET as photo } from "@/app/api/photos/[id]/route";
import { POST as settings } from "@/app/api/ai/route";
import { GET as backup, POST as restore } from "@/app/api/backup/route";
const mail = "eltern@example.invalid",
  pw = "synthetisch-test-1234",
  origin = "https://test.invalid";
const req = (data: unknown) =>
  new Request(origin, {
    method: "POST",
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
const kid: Child = {
  name: "Testkind",
  avatar: "Fuchs",
  age: "",
  place: "Schule",
  likes: [],
  dislikes: [],
  excluded: ["Milch"],
  bread: [],
  layout: "",
  slots: 3,
  minutes: 12,
  notes: "",
};
async function admin() {
  await setup("test", mail, pw, "Test");
  await login(mail, pw);
  return (await identity()).user;
}
beforeEach(() => {
  reset();
  jar.clear();
  vi.useRealTimers();
  process.env.AUTH_SECRET = randomBytes(32).toString("base64");
  process.env.API_KEY_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  process.env.INITIAL_SETUP_TOKEN = "test";
  process.env.NEXT_PUBLIC_APP_URL = origin;
});
describe("Identität und Isolation", () => {
  it("nur eine parallele Einrichtung gewinnt", async () => {
    const r = await Promise.allSettled([
      setup("test", mail, pw, "A"),
      setup("test", mail, pw, "B"),
    ]);
    expect(r.filter((s) => s.status === "fulfilled")).toHaveLength(1);
    expect((await db.read<User>(boot))?.value.password).not.toContain(pw);
  });
  it("prüft Token und Passwort und beendet Sitzung", async () => {
    await expect(setup("falsch", mail, pw, "A")).rejects.toThrow();
    await admin();
    await expect(login(mail, "falsch")).rejects.toThrow();
    await logout();
    await expect(identity()).rejects.toThrow();
  });
  it("verwirft abgelaufene Sitzungen", async () => {
    await admin();
    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + 8 * 86400000);
    await expect(identity()).rejects.toThrow();
  });
  it("verweigert fremde Origins und begrenzt Versuche", async () => {
    expect(() =>
      sameOrigin(
        new Request(origin, { headers: { origin: "https://falsch.invalid" } }),
      ),
    ).toThrow();
    await limit("synthetisch", 1);
    await expect(limit("synthetisch", 1)).rejects.toThrow();
  });
  it("isoliert Familien und prüft Rollen und Fotopfade", async () => {
    const u = await admin(),
      other = await makeUser(
        "b@example.invalid",
        pw,
        "B",
        randomUUID(),
        "Familienmitglied",
      );
    const id = randomUUID();
    await mutate(u, { action: "save", kind: "children", id, data: kid });
    expect((await snapshot(other)).children).toHaveLength(0);
    await expect(
      mutate(other, {
        action: "save",
        kind: "editorial",
        id,
        data: seeds[0].data,
      }),
    ).rejects.toThrow(deny().message);
    const sid = randomUUID();
    await db.write(
      "families/" + other.family + "/photos/" + sid + ".webp",
      "privat",
    );
    expect(
      (
        await photo(new Request(origin), {
          params: Promise.resolve({ id: sid }),
        })
      ).status,
    ).toBe(404);
  });
});
describe("Planung und Speicherung", () => {
  it("validiert alle 30 Rezeptdatensätze und Profile", () => {
    expect(seeds).toHaveLength(30);
    for (const r of seeds) expect(recipe.safeParse(r.data).success).toBe(true);
    expect(child.safeParse({ ...kid, slots: 0 }).success).toBe(false);
  });
  it("wendet Ausschlüsse vor der Rangfolge an", () => {
    expect(allowed(kid, seeds[0].data)).toBe(false);
    const result = rank(
      kid,
      seeds.map((r) => ({ ...r, data: recipe.parse(r.data) })),
      [],
      [],
      [],
      [],
    );
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((r) => !r.data.allergens.includes("Milch"))).toBe(true);
    expect(monday("2026-03-29")).toBe("2026-03-23");
  });
  it("summiert kompatible Einheiten", () => {
    const i = { name: "Mehl", unit: "kg", group: "Vorrat", amount: 1 };
    expect(aggregate([i, { ...i, unit: "g", amount: 50 }])[0].amount).toBe(
      1050,
    );
  });
  it("erhält gleichzeitige Zähler und verweigert veraltete Änderungen", async () => {
    const tag = await db.write("a", 1);
    await Promise.all([
      update<number>(db, "a", (n) => n! + 1),
      update<number>(db, "a", (n) => n! + 1),
    ]);
    expect((await db.read("a"))?.value).toBe(3);
    await expect(db.write("a", 0, tag)).rejects.toThrow();
  });
  it("exportiert und restauriert Kind, Rezept, Tagebuch und Plan ohne KI", async () => {
    const u = await admin(),
      id = randomUUID();
    const r = recipe.parse(seeds[3].data);
    const shared = {
      title: r.title,
      minutes: r.minutes,
      ingredients: r.ingredients,
      date: "2026-03-23",
      childId: id,
      recipeId: "idee-4",
    };
    await mutate(u, { kind: "children", id, action: "save", data: kid });
    for (const [kind, data] of [
      ["recipes", r],
      ["plans", { ...shared, locked: true }],
      [
        "lunchboxes",
        { ...shared, before: null, after: null, feedback: {}, favorite: true },
      ],
    ])
      await mutate(u, { kind, id: randomUUID(), action: "save", data });
    const b = await (await backup()).json();
    expect(b.rows).toHaveLength(4);
    const key = "families/" + u.family + "/children/" + id + ".json";
    await db.remove(key, (await db.read(key))!.etag);
    expect((await restore(req({ ...b, apply: true }))).status).toBe(200);
    expect((await snapshot(u)).children).toHaveLength(1);
    expect(
      (await restore(req({ ...b, family: randomUUID(), apply: true }))).status,
    ).toBe(403);
  });
});
it("verschlüsselt mit neuen Nonces, bindet Nutzer und löscht Schlüssel", async () => {
  const u = await admin();
  const a = encrypt(u.id, "synthetischer-testkey");
  expect(a.iv).not.toBe(encrypt(u.id, "synthetischer-testkey").iv);
  expect(() => decrypt(randomUUID(), a)).toThrow();
  expect(decrypt(u.id, a)).toBe("synthetischer-testkey");
  const path = "users/" + u.id + "/credentials/openrouter.json";
  const etag = await db.write(path, { secret: a });
  expect((await settings(req({ action: "delete", etag }))).status).toBe(200);
  expect(await db.read(path)).toBeNull();
});
it("reserviert Budget über konkurrierende Schreibvorgänge", async () => {
  const event = { reserved: 0.6 } as Usage;
  const reserveOne = () =>
    update<Parameters<typeof reserve>[0]>(db, "usage", (w) =>
      reserve(w, event, 1),
    );
  const r = await Promise.allSettled([reserveOne(), reserveOne()]);
  expect(r.filter((s) => s.status === "fulfilled")).toHaveLength(1);
});

it("tauscht zwei Wochentage atomar und lässt gesperrte Tage stehen", async () => {
  const { planRows, savePlan, swapDays } = await import("@/lib/weeks");
  const family = randomUUID(),
    childId = randomUUID();
  const first = randomUUID(),
    second = randomUUID();
  const base = {
    childId,
    date: "2026-03-23",
    title: "Gurkendose",
    ingredients: seeds[0].data.ingredients,
    minutes: 3,
    locked: false,
    recipeId: "idee-1",
  };
  await savePlan(family, first, base);
  await savePlan(family, second, {
    ...base,
    date: "2026-03-24",
    title: "Apfeldose",
  });
  const [one, two] = await planRows(family);
  const swap = {
    first,
    second,
    childId,
    date: base.date,
    oneTag: one.etag,
    twoTag: two.etag,
  };
  await swapDays(family, swap);
  await expect(swapDays(family, swap)).rejects.toThrow();
  const rows = await planRows(family);
  expect(rows.find((r) => r.id === first)?.data.title).toBe("Apfeldose");
  const a = rows.find((r) => r.id === first)!,
    b = rows.find((r) => r.id === second)!;
  await savePlan(family, a.id, { ...a.data, locked: true }, a.etag);
  const locked = (await planRows(family)).find((r) => r.id === a.id)!;
  await expect(
    swapDays(family, { ...swap, oneTag: locked.etag, twoTag: b.etag }),
  ).rejects.toThrow("Gesperrten");
});

it("weist Modellaufrufe mit unbekannten Preisen vor der Generierung zurück", async () => {
  const { generate, defaults } = await import("@/lib/ai");
  const model = "synthetisch/test";
  const fetcher = vi.spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({
      data: [
        {
          id: model,
          context_length: 100,
          pricing: { prompt: "0", completion: "0", image: "unbekannt" },
        },
      ],
    }),
  );
  try {
    await expect(
      generate(
        randomUUID(),
        "nur-test",
        { ...defaults, model, enabled: true },
        "Rezept generieren",
        [],
        [],
      ),
    ).rejects.toThrow("Kostenobergrenze");
    expect(fetcher).toHaveBeenCalledTimes(1);
  } finally {
    fetcher.mockRestore();
  }
});

it("prüft den Bildinhalt, bereinigt Metadaten und schützt den Abruf", async () => {
  const { POST } = await import("@/app/api/photos/route");
  const { default: sharp } = await import("sharp");
  await admin();
  const send = (buf: Buffer) =>
    POST(
      new Request(origin, {
        method: "POST",
        headers: { origin, "Content-Type": "image/jpeg" },
        body: new Uint8Array(buf),
      }),
    );
  expect((await send(Buffer.from("kein Bild"))).status).toBe(400);
  const buf = await sharp({
    create: { width: 1600, height: 500, channels: 3, background: "#78a58a" },
  })
    .jpeg()
    .withMetadata()
    .toBuffer();
  const response = await send(buf);
  expect(response.status).toBe(200);
  const { id } = await response.json();
  const read = () =>
    photo(new Request(origin), { params: Promise.resolve({ id }) });
  const r = await read();
  expect(r.status).toBe(200);
  const meta = await sharp(Buffer.from(await r.arrayBuffer())).metadata();
  expect(meta.width).toBe(1400);
  expect(meta.exif).toBeUndefined();
  await logout();
  expect((await read()).status).toBe(403);
});

it("sichert den gesamten Store und erkennt eine unvollständige Sicherung vor der Wiederherstellung", async () => {
  const { exportStore, restoreStore } = await import("../scripts/backup.mjs");
  const fs = await import("node:fs/promises");
  const os = await import("node:os");
  const path = await import("node:path");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "boxbande-test-"));
  try {
    const u = await admin();
    const file = path.join(dir, "familie.jsonl");
    await db.write("users/" + u.id + "/settings.json", { schemaVersion: 1 });
    expect(await exportStore(file)).toBe(2);
    reset();
    expect(await restoreStore(file)).toBe(2);
    expect((await db.read<User>(boot))?.value.id).toBe(u.id);
    expect(await restoreStore(file)).toBe(2);
    const text = await fs.readFile(file, "utf8");
    await fs.writeFile(file, text.split("\n").slice(0, -2).join("\n"));
    reset();
    await expect(restoreStore(file)).rejects.toThrow();
    expect(await db.read(boot)).toBeNull();
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
it("füllt Fächer passend zum Profil und behält die Aufteilung beim Einlesen", async () => {
  const { optionsFor, packSection } = await import("@/lib/compartments");
  expect(optionsFor("Käse", kid)).toEqual([]);
  expect(optionsFor("Obst", { ...kid, likes: ["Birne"] })[0]).toBe("Birne");
  const food = packSection("Obst", "Birne", 0);
  const { ingredient } = await import("@/lib/model");
  expect(ingredient.parse(food).compartment).toBe("Fach 1 · Obst");
  expect(
    ingredient.parse({
      name: "Birne",
      amount: 60,
      unit: "g",
      group: "Obst & Gemüse",
    }).compartment,
  ).toBeUndefined();
});
