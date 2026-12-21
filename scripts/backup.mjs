import { createHash, randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { open, link, unlink } from "node:fs/promises";
import { resolve } from "node:path";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";
import { get, put, list } from "@vercel/blob";
import { z } from "zod";

const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const isPermanent = (path) =>
  /^(users|families|catalog)\/[a-zA-Z0-9._/-]+$/.test(path) ||
  ["system/bootstrap.json", "system/configuration.json"].includes(path);
const record = z.object({
  path: z
    .string()
    .refine(isPermanent)
    .refine((p) => !p.includes("..")),
  bytes: z.base64(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
});
const header = { format: "BoxBande-Store", schemaVersion: 1 };
async function bytesAt(path) {
  const r = await get(path, { access: "private", useCache: false });
  return r?.stream
    ? Buffer.from(await new Response(r.stream).arrayBuffer())
    : null;
}
export async function exportStore(file) {
  const temporary = file + "." + randomUUID() + ".part";
  const handle = await open(temporary, "wx", 0o600);
  let count = 0;
  const checksum = createHash("sha256");
  try {
    await handle.writeFile(JSON.stringify(header) + "\n");
    let cursor;
    do {
      const page = await list({ prefix: "", cursor, limit: 100 });
      for (const { pathname } of page.blobs) {
        if (!isPermanent(pathname)) continue;
        const bytes = await bytesAt(pathname);
        if (!bytes) throw Error("Daten während der Sicherung geändert.");
        const line = JSON.stringify({
          path: pathname,
          sha256: digest(bytes),
          bytes: bytes.toString("base64"),
        });
        await handle.writeFile(line + "\n");
        checksum.update(line + "\n");
        count++;
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    await handle.writeFile(
      JSON.stringify({ end: true, count, sha256: checksum.digest("hex") }) +
        "\n",
    );
    await handle.sync();
    await link(temporary, file);
  } finally {
    await handle.close();
    await unlink(temporary);
  }
  return count;
}
async function scan(file, apply = false) {
  const stream = createReadStream(file);
  const lines = createInterface({ input: stream, crlfDelay: Infinity });
  const checksum = createHash("sha256");
  let first = true,
    finished = false,
    count = 0;
  const seen = new Set();
  try {
    for await (const line of lines) {
      const value = JSON.parse(line);
      if (first) {
        if (value.format !== header.format || value.schemaVersion !== 1)
          throw Error("Unbekanntes Sicherungsformat.");
        first = false;
        continue;
      }
      if (finished) throw Error("Unerwartete Daten nach Abschluss.");
      if (value.end === true) {
        if (value.count !== count || value.sha256 !== checksum.digest("hex"))
          throw Error("Sicherung unvollständig.");
        finished = true;
        continue;
      }
      const row = record.parse(value);
      const bytes = Buffer.from(row.bytes, "base64");
      if (seen.has(row.path) || digest(bytes) !== row.sha256)
        throw Error("Ungültiger Sicherungseintrag.");
      seen.add(row.path);
      checksum.update(line + "\n");
      count++;
      if (apply) {
        const old = await bytesAt(row.path);
        if (old) {
          if (!old.equals(bytes))
            throw Error("Abweichender Datensatz im Zielstore.");
          continue;
        }
        await put(row.path, bytes, {
          access: "private",
          addRandomSuffix: false,
          allowOverwrite: false,
          contentType: row.path.endsWith(".webp")
            ? "image/webp"
            : "application/json",
        });
      }
    }
    if (!finished) throw Error("Sicherung unvollständig.");
    return count;
  } finally {
    lines.close();
    stream.destroy();
  }
}
export async function restoreStore(file) {
  await scan(file);
  return scan(file, true);
}
if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  const [action, file] = process.argv.slice(2);
  if (
    !["export", "restore"].includes(action) ||
    !file ||
    !process.env.BLOB_READ_WRITE_TOKEN
  ) {
    console.error(
      "Benutzung: BLOB_READ_WRITE_TOKEN setzen und npm run backup -- export|restore DATEI ausführen.",
    );
    process.exitCode = 2;
  } else {
    try {
      const n = await (action === "export" ? exportStore : restoreStore)(file);
      console.log(n + " Dokumente und Bilder verarbeitet.");
    } catch {
      console.error(
        "Sicherung fehlgeschlagen. Datei, Zugang und mögliche Konflikte im Zielstore prüfen.",
      );
      process.exitCode = 1;
    }
  }
}
