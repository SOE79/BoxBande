import { z } from "zod";
import {
  configured,
  limit,
  setup,
  login,
  logout,
  sameOrigin,
  email,
  name,
  password,
} from "@/lib/auth";
import { Problem } from "@/lib/storage";
import { json, failure, body } from "@/lib/http";
export const runtime = "nodejs";
export async function POST(req: Request) {
  try {
    if (!configured()) throw new Problem(503, "Serverkonfiguration fehlt.");
    sameOrigin(req);
    const b = await body(req, 4000);
    if (b.action === "logout") {
      await logout();
      return json({ ok: true });
    }
    const mail = email.parse(b.email);
    await limit(
      "auth-ip:" + (req.headers.get("x-vercel-forwarded-for") ?? "local"),
      50,
    );
    await limit("auth-mail:" + mail, 10);
    if (b.action === "setup")
      await setup(
        z.string().max(512).parse(b.token),
        mail,
        password.parse(b.password),
        name.parse(b.name),
      );
    else if (b.action !== "login") throw new Problem(400, "Unbekannte Aktion.");
    await login(mail, z.string().max(128).parse(b.password));
    return json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
