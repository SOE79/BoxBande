import { ZodError } from "zod";
import { Problem } from "./storage";
export const json = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export function failure(e: unknown) {
  if (e instanceof Problem) return json({ error: e.message }, e.status);
  if (e instanceof ZodError || e instanceof SyntaxError)
    return json({ error: "Bitte prüfe deine Eingaben." }, 400);
  return json({ error: "Vorgang fehlgeschlagen. Bitte erneut laden." }, 503);
}
export async function body(req: Request, max = 300000) {
  const text = await req.text();
  if (text.length > max) throw new Problem(413, "Datei zu groß.");
  return JSON.parse(text);
}
