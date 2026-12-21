import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db, collect, update, conflict, Problem } from "./storage";
import { monday, shift, plan, uuid, type Row, type Plan } from "./model";
type Week = { schemaVersion: 1; days: Row<Plan>[] };
const root = (family: string) => "families/" + family + "/weekly-plans/";
function path(family: string, childId: string, date: string) {
  return root(family) + childId + "/" + monday(date) + ".json";
}
export async function planRows(family: string) {
  return (await collect<Week>(root(family))).flatMap((r) => r.value.days);
}
export async function savePlan(
  family: string,
  id: string,
  value: Plan,
  etag?: string,
) {
  if (value.date > shift(monday(value.date), 4))
    throw new Problem(400, "Bitte Montag bis Freitag wählen.");
  await update<Week>(db, path(family, value.childId, value.date), (week) => {
    const days = week?.days ?? [];
    const old = days.find((r) => r.id === id || r.data.date === value.date);
    if (old?.etag !== etag || (old && old.id !== id)) throw conflict();
    return {
      schemaVersion: 1,
      days: [
        ...days.filter((r) => r.id !== id),
        { id, etag: randomUUID(), data: value },
      ],
    };
  });
}
export const swapInput = z.object({
  first: uuid,
  second: uuid,
  oneTag: z.string(),
  twoTag: z.string(),
  childId: uuid,
  date: plan.shape.date,
});
export async function swapDays(family: string, input: unknown) {
  const b = swapInput.parse(input);
  await update<Week>(db, path(family, b.childId, b.date), (week) => {
    const a = week?.days.find((r) => r.id === b.first),
      c = week?.days.find((r) => r.id === b.second);
    if (
      !week ||
      !a ||
      !c ||
      a.id === c.id ||
      a.etag !== b.oneTag ||
      c.etag !== b.twoTag
    )
      throw conflict();
    if (a.data.locked || c.data.locked)
      throw new Problem(409, "Gesperrten Tag zuerst entsperren.");
    return {
      ...week,
      days: week.days.map((r) =>
        r.id === a.id || r.id === c.id
          ? {
              ...r,
              etag: randomUUID(),
              data: { ...(r.id === a.id ? c : a).data, date: r.data.date },
            }
          : r,
      ),
    };
  });
}
