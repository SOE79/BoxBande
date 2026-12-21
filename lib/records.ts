import { planRows, savePlan } from "./weeks";
import { z } from "zod";
import { db, collect, Problem } from "./storage";
import {
  schemas,
  uuid,
  type Kind,
  type Data,
  type Child,
  type Row,
  type Recipe,
} from "./model";
import { allowed } from "./planning";
import seeds from "./seeds.json";
import { deny, type User } from "./auth";
export const kinds = Object.keys(schemas) as Kind[];
export const globalKind = (kind: Kind) =>
  kind === "editorial" || kind === "categories";
export function prefix(u: User, k: Kind) {
  return (globalKind(k) ? "catalog/" : "families/" + u.family + "/") + k + "/";
}
export type Envelope = { schemaVersion: 1; data: unknown };
export async function records(u: User, k: Kind) {
  if (k === "plans") return planRows(u.family);
  return (await collect<Envelope>(prefix(u, k))).map((row) => ({
    id: row.path.split("/").pop()!.slice(0, -5),
    etag: row.etag,
    data: schemas[k].parse(row.value.data),
  }));
}
export async function snapshot(u: User): Promise<Data> {
  const data = Object.fromEntries(
    await Promise.all(kinds.map(async (k) => [k, await records(u, k)])),
  ) as Data;
  const custom = new Map(data.editorial.map((r) => [r.id, r]));
  for (const r of seeds as Row<Recipe>[])
    if (!custom.has(r.id)) custom.set(r.id, r);
  data.editorial = [...custom.values()].filter(
    (r) => u.role === "Administrator" || r.data.status === "Freigegeben",
  );
  return data;
}
export const command = z.object({
  kind: z.enum(kinds as [Kind, ...Kind[]]),
  id: z.string().regex(/^(?:[a-f0-9-]{36}|idee-\d{1,2})$/),
  etag: z.string().min(1).max(200).optional(),
  data: z.unknown().optional(),
  action: z.enum(["save", "delete"]),
});
export async function mutate(u: User, input: unknown) {
  const b = command.parse(input);
  if (globalKind(b.kind) && u.role !== "Administrator") throw deny();
  if (!b.id.startsWith("idee-")) uuid.parse(b.id);
  else if (b.kind !== "editorial") throw deny();
  const path = prefix(u, b.kind) + b.id + ".json";
  const etag = b.etag === "start" ? undefined : b.etag;
  if (b.kind === "plans" && b.action === "delete")
    throw new Problem(400, "Der Tag kann neu beplant werden.");
  if (b.action === "delete") {
    if (!etag)
      throw new Problem(400, "Dieser Eintrag kann nur bearbeitet werden.");
    await db.remove(path, etag);
    return;
  }
  const data = schemas[b.kind].parse(b.data);
  if ("childId" in data) {
    const kid = await db.read<{ data: Child }>(
      prefix(u, "children") + data.childId + ".json",
    );
    if (!kid) throw new Problem(400, "Kind fehlt.");
    if (b.kind === "plans" && "locked" in data) {
      const rid = z
        .string()
        .regex(/^(?:[a-f0-9-]{36}|idee-\d{1,2})$/)
        .parse(data.recipeId);
      const local = await db.read<{ data: Recipe }>(
        prefix(u, "recipes") + rid + ".json",
      );
      const central =
        local ??
        (await db.read<{ data: Recipe }>(
          prefix(u, "editorial") + rid + ".json",
        ));
      const source =
        central?.value.data ?? seeds.find((r) => r.id === rid)?.data;
      if (
        !allowed(kid.value.data, {
          ingredients: data.ingredients,
          allergens: source?.allergens ?? [],
        })
      )
        throw new Problem(400, "Ausgeschlossene Zutat im Plan.");
      return savePlan(u.family, b.id, data, etag);
    }
  }
  return db.write(path, { schemaVersion: 1, data }, etag);
}
