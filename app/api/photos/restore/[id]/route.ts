import { identity, sameOrigin, deny } from "@/lib/auth";
import { get, put } from "@vercel/blob";
import { uuid } from "@/lib/model";
import { json, failure } from "@/lib/http";
import { Problem } from "@/lib/storage";
import sharp from "sharp";
export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    sameOrigin(req);
    const { user } = await identity();
    if (user.role !== "Administrator") throw deny();
    const id = uuid.parse((await ctx.params).id);
    const path = "families/" + user.family + "/photos/" + id + ".webp";
    const buf = Buffer.from(await req.arrayBuffer());
    if (buf.length > 3500000) throw new Problem(413, "Bild zu groß.");
    const img = sharp(buf, { limitInputPixels: 24000000 });
    const meta = await img.metadata();
    if (
      meta.format !== "webp" ||
      meta.exif ||
      meta.xmp ||
      meta.iptc ||
      meta.width > 1400 ||
      meta.height > 1400
    )
      throw new Problem(400, "Ungültiges Sicherungsbild.");
    await img.stats();
    const old = await get(path, { access: "private", useCache: false });
    if (old?.stream) {
      if (
        !buf.equals(Buffer.from(await new Response(old.stream).arrayBuffer()))
      )
        throw new Problem(409, "Abweichendes Foto.");
    } else
      await put(path, buf, {
        access: "private",
        addRandomSuffix: false,
        contentType: "image/webp",
      });
    return json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
