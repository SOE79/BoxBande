import Workspace from "@/components/workspace";
import { configured, identity, boot, publicUser } from "@/lib/auth";
import { db, Problem } from "@/lib/storage";
import Access from "@/components/access";
export const dynamic = "force-dynamic";
async function state() {
  if (!configured()) return { mode: "config" as const };
  try {
    return { user: publicUser((await identity()).user) };
  } catch (e) {
    if (e instanceof Problem) {
      try {
        return {
          mode: (await db.read(boot))
            ? ("login" as const)
            : process.env.INITIAL_SETUP_TOKEN
              ? ("setup" as const)
              : ("token" as const),
        };
      } catch {}
    }
    return { mode: "unavailable" as const };
  }
}
export default async function Page() {
  const s = await state();
  return s.user ? <Workspace user={s.user} /> : <Access mode={s.mode!} />;
}
