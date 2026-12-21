import { swapDays } from "@/lib/weeks";
import { identity, publicUser, sameOrigin } from "@/lib/auth";
import { snapshot, mutate } from "@/lib/records";
import { json, failure, body } from "@/lib/http";
export async function GET() {
  try {
    const { user } = await identity(true);
    return json({ user: publicUser(user), data: await snapshot(user) });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const { user } = await identity();
    const b = await body(req);
    if (b.action === "swap") await swapDays(user.family, b);
    else await mutate(user, b);
    return json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
