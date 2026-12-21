import { identity } from "@/lib/auth";
import { get } from "@vercel/blob";
import { uuid } from "@/lib/model";
import { failure } from "@/lib/http";
export async function GET(
  _: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await identity();
    const id = uuid.parse((await ctx.params).id);
    for (const root of ["families/" + user.family, "catalog"]) {
      const result = await get(root + "/photos/" + id + ".webp", {
        access: "private",
        useCache: false,
      });
      if (result?.stream)
        return new Response(result.stream, {
          headers: {
            "Content-Type": "image/webp",
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
          },
        });
    }
    return new Response(null, { status: 404 });
  } catch (e) {
    return failure(e);
  }
}
