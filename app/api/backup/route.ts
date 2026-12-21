import { z } from "zod";
import { identity, sameOrigin, deny } from "@/lib/auth";
import { kinds, records, globalKind, mutate } from "@/lib/records";
import { Problem } from "@/lib/storage";
import { schemas } from "@/lib/model";
import { json, failure, body } from "@/lib/http";
const entry = z.object({
  kind: z.enum(kinds as [(typeof kinds)[number], ...typeof kinds]),
  id: z.string(),
  data: z.unknown(),
});
export async function GET() {
  try {
    const { user } = await identity();
    if (user.role !== "Administrator") throw deny();
    const rows = [];
    for (const k of kinds.filter((k) => !globalKind(k)))
      for (const r of await records(user, k))
        rows.push({ kind: k, id: r.id, data: r.data });
    return json({
      schemaVersion: 1,
      family: user.family,
      created: new Date().toISOString(),
      rows,
    });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const { user } = await identity();
    if (user.role !== "Administrator") throw deny();
    const b = z
      .object({
        family: z.uuid(),
        schemaVersion: z.literal(1),
        rows: z.array(entry).max(10000),
        apply: z.boolean(),
      })
      .parse(await body(req, 3500000));
    if (b.family !== user.family) throw deny();
    for (const r of b.rows) {
      if (globalKind(r.kind) || !z.uuid().safeParse(r.id).success) throw deny();
      schemas[r.kind].parse(r.data);
    }
    if (b.apply) {
      for (const k of kinds.filter((k) => !globalKind(k))) {
        const batch = b.rows.filter((r) => r.kind === k);
        if (!batch.length) continue;
        const existing = new Map(
          (await records(user, k)).map((r) => [r.id, r]),
        );
        for (const r of batch) {
          const old = existing.get(r.id);
          if (old && JSON.stringify(old.data) === JSON.stringify(r.data))
            continue;
          if (old)
            throw new Problem(
              409,
              "Abweichender vorhandener Eintrag. Bestehende Daten bleiben erhalten.",
            );
          await mutate(user, { action: "save", ...r });
        }
      }
    }
    return json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
