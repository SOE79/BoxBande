import { z } from "zod";
import { identity, sameOrigin } from "@/lib/auth";
import { db } from "@/lib/storage";
import { json, failure, body } from "@/lib/http";
const path = (id: string) => "users/" + id + "/settings.json";
export async function GET() {
  try {
    const { user } = await identity();
    const row = await db.read<{ childId: string }>(path(user.id));
    return json({ childId: row?.value.childId ?? "", etag: row?.etag });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const { user } = await identity();
    const b = z
      .object({ childId: z.uuid(), etag: z.string().optional() })
      .parse(await body(req));
    if (
      !(await db.read(
        "families/" + user.family + "/children/" + b.childId + ".json",
      ))
    )
      return json({ error: "Kind nicht gefunden." }, 404);
    const etag = await db.write(
      path(user.id),
      { schemaVersion: 1, childId: b.childId },
      b.etag,
    );
    return json({ etag });
  } catch (e) {
    return failure(e);
  }
}
