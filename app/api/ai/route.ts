import { z } from "zod";
import { get } from "@vercel/blob";
import { identity, sameOrigin, limit } from "@/lib/auth";
import { db, Problem } from "@/lib/storage";
import { json, failure, body } from "@/lib/http";
import {
  aiReady,
  settings,
  defaults,
  functionsAI,
  encrypt,
  decrypt,
  openRouter,
  generate,
  usagePath,
  type Wallet,
} from "@/lib/ai";
import { uuid, type Child } from "@/lib/model";
import { collect } from "@/lib/storage";
const base = (id: string) => "users/" + id + "/";
type Config = {
  schemaVersion: 1;
  settings: typeof defaults & { budget: number | null };
  secret: ReturnType<typeof encrypt> | null;
};
type Stored = Omit<Config, "settings"> & { settings: z.infer<typeof settings> };
export async function GET() {
  try {
    const { user } = await identity();
    const c = await db.read<Stored>(
      base(user.id) + "credentials/openrouter.json",
    );
    return json({
      ready: aiReady(),
      configured: !!c?.value.secret,
      settings: c?.value.settings ?? defaults,
      etag: c?.etag,
      events: (await db.read<Wallet>(usagePath(user.id)))?.value.events ?? [],
    });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const { user } = await identity();
    const b = await body(req, 12000);
    const path = base(user.id) + "credentials/openrouter.json";
    const old = await db.read<Stored>(path);
    if (b.action === "delete") {
      if (old) await db.remove(path, z.string().parse(b.etag));
      return json({ ok: true });
    }
    if (!aiReady()) throw new Problem(503, "KI nicht eingerichtet.");
    if (b.action === "save") {
      const value = settings.parse(b.settings);
      const secret = b.key
        ? encrypt(user.id, z.string().min(8).max(4096).parse(b.key))
        : (old?.value.secret ?? null);
      await db.write(
        path,
        { schemaVersion: 1, settings: value, secret },
        z.string().optional().parse(b.etag),
      );
      return json({ ok: true });
    }
    if (!old?.value.secret) throw new Problem(400, "API-Key fehlt.");
    await limit("ai:" + user.id, 30);
    const token = decrypt(user.id, old.value.secret);
    if (b.action === "test") {
      await openRouter.test(token);
      return json({ ok: true });
    }
    if (b.action !== "generate") throw new Problem(400, "Unbekannte Aktion.");
    const feature = z.enum(functionsAI).parse(b.feature);
    const foods = z
      .array(z.string().trim().min(1).max(80))
      .max(25)
      .parse(b.foods);
    const ids = z.array(uuid).max(2).parse(b.photos);
    const requiredPhotos =
      feature === "Fotos vergleichen"
        ? 2
        : feature === "Brotdosenfoto analysieren"
          ? 1
          : 0;
    if (new Set(ids).size !== requiredPhotos || ids.length !== requiredPhotos)
      throw new Problem(
        400,
        "Bitte die zur Funktion passende Anzahl unterschiedlicher Fotos auswählen.",
      );
    const children = (
      await collect<{ data: Child }>("families/" + user.family + "/children/")
    ).map((r) => ({
      id: r.path.split("/").pop()!.slice(0, -5),
      ...r.value.data,
    }));
    const selected = b.childId
      ? children.find((c) => c.id === uuid.parse(b.childId))
      : null;
    if (b.childId && !selected) throw new Problem(400, "Kind nicht gefunden.");
    const excluded = [
      ...new Set((selected ? [selected] : children).flatMap((c) => c.excluded)),
    ];
    const privateWords = [user.name, user.email, ...children.map((c) => c.name)]
      .map((s) => s.trim().toLocaleLowerCase("de"))
      .filter(Boolean);
    if (
      [...foods, ...excluded].some((s) =>
        privateWords.some((word) => s.toLocaleLowerCase("de").includes(word)),
      )
    )
      throw new Problem(400, "Persönliche Angaben aus den Zutaten entfernen.");
    if (ids.length && b.consent !== true)
      throw new Problem(400, "Bildfreigabe fehlt.");
    const photos = [];
    for (const id of ids) {
      const photo = await get(
        "families/" + user.family + "/photos/" + id + ".webp",
        { access: "private", useCache: false },
      );
      if (!photo?.stream) throw new Problem(404, "Foto fehlt.");
      photos.push(
        "data:image/webp;base64," +
          Buffer.from(await new Response(photo.stream).arrayBuffer()).toString(
            "base64",
          ),
      );
    }
    return json(
      await generate(
        user.id,
        token,
        old.value.settings,
        feature,
        foods,
        photos,
        excluded,
      ),
    );
  } catch (e) {
    return failure(e);
  }
}
