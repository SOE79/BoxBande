import {
  randomBytes,
  randomUUID,
  createHash,
  timingSafeEqual,
} from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { z } from "zod";
import { db, Problem, update } from "./storage";
export const email = z
  .email()
  .max(254)
  .transform((v) => v.toLowerCase());
export const password = z.string().min(12).max(128);
export const name = z.string().trim().min(1).max(80);
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
export const boot = "system/bootstrap.json";
export type User = {
  schemaVersion: 1;
  id: string;
  family: string;
  name: string;
  email: string;
  password: string;
  role: "Administrator" | "Familienmitglied";
  active: boolean;
  epoch: number;
};
type Session = {
  schemaVersion: 1;
  userPath: string;
  userId: string;
  epoch: number;
  expires: number;
};
export function configured() {
  return !!(
    process.env.BLOB_READ_WRITE_TOKEN &&
    (process.env.AUTH_SECRET?.length ?? 0) >= 32 &&
    process.env.NEXT_PUBLIC_APP_URL
  );
}
const secret = () => new TextEncoder().encode(process.env.AUTH_SECRET);
export const cookieName = "__Host-boxbande";
export const deny = () => new Problem(403, "Kein Zugriff.");
export async function makeUser(
  mail: string,
  pw: string,
  display: string,
  family: string,
  role: User["role"],
): Promise<User> {
  return {
    schemaVersion: 1,
    id: randomUUID(),
    email: email.parse(mail),
    password: await hash(password.parse(pw)),
    name: name.parse(display),
    family,
    role,
    active: true,
    epoch: 0,
  };
}
export async function setup(
  token: string,
  mail: string,
  pw: string,
  display: string,
) {
  const expected = process.env.INITIAL_SETUP_TOKEN;
  if (
    !expected ||
    !timingSafeEqual(
      Buffer.from(digest(expected)),
      Buffer.from(digest(token)),
    ) ||
    (await db.read(boot))
  )
    throw deny();
  await db.write(
    boot,
    await makeUser(mail, pw, display, randomUUID(), "Administrator"),
  );
}
export async function lookup(mail: string) {
  const first = await db.read<User>(boot);
  return first?.value.email === mail
    ? boot
    : "users/by-email/" + digest(mail) + ".json";
}
export async function limit(key: string, max: number) {
  const bucket = Math.floor(Date.now() / 900000);
  await update<{ schemaVersion: number; n: number }>(
    db,
    "system/limits/" + bucket + "/" + digest(key) + ".json",
    (old) => {
      if ((old?.n ?? 0) >= max)
        throw new Problem(
          429,
          "Zu viele Versuche. Bitte später erneut versuchen.",
        );
      return { schemaVersion: 1, n: (old?.n ?? 0) + 1 };
    },
  );
}
const lifetime = 7 * 86400000;
async function issue(
  userPath: string,
  userId: string,
  epoch: number,
  expires: number,
) {
  const sid = randomBytes(32).toString("base64url");
  await db.write("sessions/" + digest(sid) + ".json", {
    schemaVersion: 1,
    userPath,
    userId,
    epoch,
    expires,
  });
  const jwt = await new SignJWT({ sid })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(Math.floor(expires / 1000))
    .sign(secret());
  (await cookies()).set(cookieName, jwt, {
    secure: true,
    httpOnly: true,
    sameSite: "strict",
    path: "/",
    expires: new Date(expires),
  });
}
export async function login(mail: string, pw: string) {
  const path = await lookup(email.parse(mail));
  const u = await db.read<User>(path);
  if (!u?.value.active || !(await verify(u.value.password, pw)))
    throw new Problem(401, "Anmeldung fehlgeschlagen.");
  await issue(path, u.value.id, u.value.epoch, Date.now() + lifetime);
}
export async function identity(rotate = false) {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) throw deny();
  const verified = await jwtVerify(token, secret(), {
    algorithms: ["HS256"],
  }).catch(() => {
    throw deny();
  });
  const path = "sessions/" + digest(String(verified.payload.sid)) + ".json";
  const session = await db.read<Session>(path);
  if (!session || session.value.expires <= Date.now()) throw deny();
  const user = await db.read<User>(session.value.userPath);
  if (
    !user?.value.active ||
    user.value.id !== session.value.userId ||
    user.value.epoch !== session.value.epoch
  )
    throw deny();
  if (rotate && Date.now() / 1000 - (verified.payload.iat ?? 0) > 86400) {
    await db.remove(path, session.etag);
    await issue(
      session.value.userPath,
      user.value.id,
      user.value.epoch,
      session.value.expires,
    );
  }
  return {
    user: user.value,
    userPath: session.value.userPath,
    userTag: user.etag,
    path,
    etag: session.etag,
  };
}
export async function logout() {
  const s = await identity();
  await db.remove(s.path, s.etag);
  (await cookies()).delete(cookieName);
}
export const publicUser = (u: User) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  active: u.active,
  family: u.family,
});
export function sameOrigin(req: Request) {
  let url: URL;
  try {
    url = new URL(process.env.NEXT_PUBLIC_APP_URL ?? "");
  } catch {
    throw deny();
  }
  if (req.headers.get("origin") !== url.origin) throw deny();
}
