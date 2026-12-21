import { identity, sameOrigin } from "@/lib/auth";
import { put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { Problem } from "@/lib/storage";
import { json, failure } from "@/lib/http";
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const { user } = await identity();
    const bytes = Buffer.from(await req.arrayBuffer());
    if (bytes.length > 3500000) throw new Problem(413, "Bild zu groß.");
    const input = sharp(bytes, {
      limitInputPixels: 24000000,
      failOn: "warning",
    });
    const meta = await input.metadata().catch(() => {
      throw new Problem(400, "Ungültiges Bild.");
    });
    if (
      !["jpeg", "png", "webp"].includes(meta.format ?? "") ||
      (meta.pages ?? 1) > 1
    )
      throw new Problem(400, "Bitte JPEG, PNG oder WebP wählen.");
    const id = randomUUID();
    const catalog = new URL(req.url).searchParams.get("catalog") === "1";
    if (catalog && user.role !== "Administrator")
      throw new Problem(403, "Kein Zugriff.");
    await put(
      (catalog ? "catalog" : "families/" + user.family) +
        "/photos/" +
        id +
        ".webp",
      await input
        .rotate()
        .resize({
          width: 1400,
          height: 1400,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 78 })
        .toBuffer(),
      { access: "private", contentType: "image/webp", addRandomSuffix: false },
    );
    return json({ id });
  } catch (e) {
    return failure(e);
  }
}
