// Flüchtiger SDK-Ersatz nur im lokalen Testprozess.
const memory = globalThis as typeof globalThis & {
  boxBandeTestBlobs?: Map<string, { bytes: Uint8Array; etag: string }>;
};
const blobs = (memory.boxBandeTestBlobs ??= new Map());
export class BlobPreconditionFailedError extends Error {}
export function reset() {
  blobs.clear();
}
export async function put(
  path: string,
  body: string | Uint8Array,
  o: { ifMatch?: string; allowOverwrite?: boolean; access: string },
) {
  if (o.access !== "private") throw Error("Privater Zugriff erforderlich");
  const old = blobs.get(path);
  if ((old && !o.allowOverwrite) || (o.ifMatch && old?.etag !== o.ifMatch))
    throw new BlobPreconditionFailedError();
  const etag = crypto.randomUUID();
  blobs.set(path, {
    etag,
    bytes:
      typeof body === "string"
        ? new TextEncoder().encode(body)
        : new Uint8Array(body),
  });
  return { etag };
}
export async function get(path: string) {
  const r = blobs.get(path);
  return r
    ? {
        stream: new Response(Buffer.from(r.bytes)).body,
        blob: { etag: r.etag },
      }
    : null;
}
export async function del(path: string, o: { ifMatch: string }) {
  if (blobs.get(path)?.etag !== o.ifMatch)
    throw new BlobPreconditionFailedError();
  blobs.delete(path);
}
export async function list(o: {
  prefix: string;
  cursor?: string;
  limit: number;
}) {
  const keys = [...blobs.keys()]
    .filter((k) => k.startsWith(o.prefix))
    .sort()
    .filter((k) => !o.cursor || k > o.cursor);
  const page = keys.slice(0, o.limit);
  return {
    blobs: page.map((pathname) => ({ pathname })),
    hasMore: keys.length > page.length,
    cursor: page.at(-1),
  };
}
