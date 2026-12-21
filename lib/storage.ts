import { get, put, del, list, BlobPreconditionFailedError } from "@vercel/blob";
export class Problem extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const conflict = () =>
  new Problem(409, "Der Stand hat sich geändert. Bitte neu laden.");
export interface DocumentRepository {
  read<T>(path: string): Promise<{ value: T; etag: string } | null>;
  write(path: string, value: unknown, etag?: string): Promise<string>;
  remove(path: string, etag: string): Promise<void>;
  paths(prefix: string): AsyncIterable<string>;
}
export class VercelBlobStorageAdapter implements DocumentRepository {
  async read<T>(path: string) {
    const result = await get(path, { access: "private", useCache: false });
    if (!result?.stream) return null;
    return {
      value: JSON.parse(await new Response(result.stream).text()) as T,
      etag: result.blob.etag,
    };
  }
  async write(path: string, value: unknown, etag?: string) {
    try {
      return (
        await put(path, JSON.stringify(value), {
          access: "private",
          contentType: "application/json",
          addRandomSuffix: false,
          allowOverwrite: !!etag,
          ifMatch: etag,
        })
      ).etag;
    } catch (e) {
      if (
        e instanceof BlobPreconditionFailedError ||
        (!etag && (await this.read(path)))
      )
        throw conflict();
      throw e;
    }
  }
  async remove(path: string, etag: string) {
    try {
      await del(path, { ifMatch: etag });
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError) throw conflict();
      throw e;
    }
  }
  async *paths(prefix: string) {
    let cursor: string | undefined;
    do {
      const page = await list({ prefix, cursor, limit: 100 });
      for (const item of page.blobs) yield item.pathname;
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  }
}
export const db: DocumentRepository = new VercelBlobStorageAdapter();
export async function collect<T>(prefix: string) {
  const rows = [];
  for await (const path of db.paths(prefix)) {
    const row = await db.read<T>(path);
    if (row) rows.push({ ...row, path });
  }
  return rows;
}
export async function update<T>(
  repo: DocumentRepository,
  path: string,
  change: (current: T | null) => T,
) {
  for (let i = 0; i < 5; i++) {
    const old = await repo.read<T>(path);
    const value = change(old?.value ?? null);
    try {
      await repo.write(path, value, old?.etag);
      return value;
    } catch (e) {
      if (!(e instanceof Problem && e.status === 409)) throw e;
    }
  }
  throw conflict();
}
