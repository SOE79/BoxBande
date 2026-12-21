import { z } from "zod";
import { hash, verify } from "@node-rs/argon2";
import { randomUUID } from "node:crypto";
import {
  identity,
  sameOrigin,
  boot,
  lookup,
  email,
  makeUser,
  publicUser,
  deny,
  password,
  type User,
} from "@/lib/auth";
import { db, collect, Problem } from "@/lib/storage";
import { json, body, failure } from "@/lib/http";
import { uuid } from "@/lib/model";
export async function GET(req: Request) {
  try {
    const s = await identity();
    if (s.user.role !== "Administrator") throw deny();
    if (new URL(req.url).searchParams.get("usage") === "1") {
      const { list } = await import("@vercel/blob");
      let cursor: string | undefined,
        bytes = 0,
        count = 0;
      do {
        const page = await list({ cursor, limit: 1000 });
        for (const blob of page.blobs) {
          bytes += blob.size;
          count++;
        }
        cursor = page.hasMore ? page.cursor : undefined;
      } while (cursor);
      return json({ bytes, count });
    }
    const rows = await collect<User>("users/by-email/");
    const first = await db.read<User>(boot);
    return json({
      users: [...(first ? [first] : []), ...rows]
        .filter((r) => r.value.active || r.value.email)
        .map((r) => ({ ...publicUser(r.value), etag: r.etag })),
      storage: "Privater Blob-Store erreichbar",
      size: null,
    });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const s = await identity();
    const b = await body(req, 5000);
    if (["password", "revoke", "deleteSelf"].includes(b.action)) {
      if (
        !(await verify(s.user.password, z.string().max(128).parse(b.current)))
      )
        throw deny();
      if (b.action === "deleteSelf") {
        if (s.user.role === "Administrator") {
          const admins = [
            ...(await collect<User>("users/by-email/")).map((r) => r.value),
            (await db.read<User>(boot))?.value,
          ];
          if (
            !admins.some(
              (u) =>
                u?.active && u.role === "Administrator" && u.id !== s.user.id,
            )
          )
            throw new Problem(
              409,
              "Lege zuerst ein weiteres aktives Administratorkonto an.",
            );
        }
        const blockedTag = await db.write(
          s.userPath,
          { ...s.user, active: false, epoch: s.user.epoch + 1 },
          s.userTag,
        );
        for await (const path of db.paths("users/" + s.user.id + "/")) {
          const r = await db.read(path);
          if (r) await db.remove(path, r.etag);
        }
        if (s.userPath === boot)
          await db.write(
            boot,
            { schemaVersion: 1, initialized: true },
            blockedTag,
          );
        else await db.remove(s.userPath, blockedTag);
      } else
        await db.write(
          s.userPath,
          {
            ...s.user,
            epoch: s.user.epoch + 1,
            password:
              b.action === "password"
                ? await hash(password.parse(b.password))
                : s.user.password,
          },
          s.userTag,
        );
      return json({ ok: true });
    }
    if (s.user.role !== "Administrator") throw deny();
    const mail = email.parse(b.email);
    const path = await lookup(mail);
    if (b.action === "create") {
      if (path === boot) throw new Problem(409, "E-Mail bereits vergeben.");
      await db.write(
        path,
        await makeUser(
          mail,
          b.password,
          b.name,
          b.family === "neu"
            ? randomUUID()
            : uuid.parse(b.family ?? s.user.family),
          z.enum(["Administrator", "Familienmitglied"]).parse(b.role),
        ),
      );
      return json({ ok: true });
    }
    const row = await db.read<User>(path);
    if (!row) throw new Problem(404, "Benutzer fehlt.");
    if (s.userPath === path && b.action === "disable") throw deny();
    const u = { ...row.value, epoch: row.value.epoch + 1 };
    switch (b.action) {
      case "disable":
        u.active = false;
        break;
      case "reset":
        u.password = await hash(password.parse(b.password));
        break;
      case "move":
        u.family = b.family === "neu" ? randomUUID() : uuid.parse(b.family);
        break;
      case "revokeMember":
        break;
      default:
        throw new Problem(400, "Unbekannte Aktion.");
    }
    await db.write(path, u, z.string().parse(b.etag));
    return json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
