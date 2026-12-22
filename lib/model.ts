import { z } from "zod";
const short = z.string().trim().min(1).max(150),
  note = z.string().trim().max(2500),
  tags = z.array(short).max(100);
export const uuid = z.uuid(),
  date = z.iso.date();
export const ingredient = z.object({
  name: short,
  amount: z.number().positive().max(10000),
  unit: short,
  group: short,
  compartment: short.optional(),
});
export type Ingredient = z.infer<typeof ingredient>;
export const child = z.object({
  name: short,
  avatar: z.enum(["Fuchs", "Bär", "Hase", "Igel"]),
  age: note,
  place: z.enum(["Kindergarten", "Schule"]),
  likes: tags,
  dislikes: tags,
  excluded: tags,
  bread: tags,
  layout: note,
  slots: z.number().int().min(1).max(30),
  minutes: z.number().int().min(1).max(240),
  notes: note,
});
export const recipe = z.object({
  title: short,
  description: note,
  image: z
    .string()
    .regex(
      /^(?:\/art\/(?:[a-z]+\.svg|idee-\d+\.webp)|\/api\/photos\/[a-f0-9-]{36})$/,
    ),
  categories: tags,
  ingredients: z.array(ingredient).min(1).max(100),
  steps: tags.min(1),
  minutes: z.number().int().min(1).max(240),
  evening: note,
  slots: note,
  transport: note,
  allergens: tags,
  checked: z.boolean(),
  swaps: tags,
  tags,
  favorite: z.boolean(),
  prompt: note,
  hook: note,
  reel: note,
  video: note,
  voice: note,
  scene: note,
  caption: note,
  hashtags: tags,
  status: z.enum(["Entwurf", "Freigegeben"]),
});
export const ratings = [
  "Gerne gegessen",
  "Teilweise übrig",
  "Zurückgebracht",
  "Heute nicht gewollt",
  "Unbekannt",
  "Nicht bewertbar",
] as const;
export const lunch = z.object({
  childId: uuid,
  date,
  title: short,
  ingredients: z.array(ingredient).min(1),
  minutes: z.number().int().min(1).max(240),
  favorite: z.boolean(),
  before: uuid.nullable(),
  after: uuid.nullable(),
  feedback: z.record(short, z.enum(ratings)),
  recipeId: short.optional(),
});
export const plan = z.object({
  childId: uuid,
  date,
  title: short,
  ingredients: z.array(ingredient).min(1),
  minutes: z.number().int().positive(),
  locked: z.boolean(),
  recipeId: short,
});
export const item = ingredient.extend({
  checked: z.boolean(),
  available: z.boolean(),
  source: z.enum(["manuell", "Plan"]),
  week: date,
});
export const schemas = {
  children: child,
  recipes: recipe,
  lunchboxes: lunch,
  plans: plan,
  shopping: item,
  categories: z.object({ name: short }),
  editorial: recipe,
};
export type Kind = keyof typeof schemas;
export type Child = z.infer<typeof child>;
export type Recipe = z.infer<typeof recipe>;
export type Lunch = z.infer<typeof lunch>;
export type Plan = z.infer<typeof plan>;
export type Item = z.infer<typeof item>;
export type Row<T> = { id: string; etag: string; data: T };
export type Data = {
  children: Row<Child>[];
  recipes: Row<Recipe>[];
  editorial: Row<Recipe>[];
  lunchboxes: Row<Lunch>[];
  plans: Row<Plan>[];
  shopping: Row<Item>[];
  categories: Row<{ name: string }>[];
};
export function today(d = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}
export function shift(day: string, n: number) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function monday(day: string) {
  return shift(day, -((new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7));
}
export const german = (day: string) => day.split("-").reverse().join(".");
