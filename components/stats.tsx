"use client";
import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { today, shift, german, type Lunch } from "@/lib/model";
export default function Stats({ entries }: { entries: Lunch[] }) {
  const [from, start] = useState(shift(today(), -6)),
    [to, end] = useState(today());
  const values = entries.filter((i) => i.date >= from && i.date <= to);
  const counts = (items: string[]) =>
    Object.entries(
      items.reduce<Record<string, number>>(
        (a, b) => ({ ...a, [b]: (a[b] ?? 0) + 1 }),
        {},
      ),
    ).sort((a, b) => b[1] - a[1]);
  return (
    <>
      <div className="actions">
        {[7, 30, 90].map((n) => (
          <button
            className="chip"
            key={n}
            onClick={() => {
              start(shift(today(), 1 - n));
              end(today());
            }}
          >
            {n} Tage
          </button>
        ))}
        <label>
          Von
          <input
            type="date"
            value={from}
            onChange={(e) => start(e.target.value)}
          />
        </label>
        <label>
          Bis
          <input type="date" value={to} onChange={(e) => end(e.target.value)} />
        </label>
      </div>
      <p>
        {values.length} Brotdosen · Ø{" "}
        {values.length
          ? Math.round(
              values.reduce((a, b) => a + b.minutes, 0) / values.length,
            )
          : "–"}{" "}
        Min.
      </p>
      {values.length < 5 && (
        <p>Für verlässliche Vorlieben fehlen noch Rückmeldungen.</p>
      )}
      <div className="gridcards">
        {[
          [
            "Häufig eingepackt",
            values.flatMap((v) => v.ingredients.map((i) => i.name)),
          ],
          [
            "Gerne gegessen",
            values.flatMap((v) =>
              Object.keys(v.feedback).filter(
                (k) => v.feedback[k] === "Gerne gegessen",
              ),
            ),
          ],
          [
            "Zurückgebracht",
            values.flatMap((v) =>
              Object.keys(v.feedback).filter(
                (k) => v.feedback[k] === "Zurückgebracht",
              ),
            ),
          ],
          [
            "Beliebte Kombinationen",
            values
              .filter(
                (v) =>
                  v.favorite ||
                  Object.values(v.feedback).includes("Gerne gegessen"),
              )
              .map((v) => v.title),
          ],
        ].map(([title, items]) => (
          <article key={String(title)}>
            <h3>{title}</h3>
            {counts(items as string[])
              .slice(0, 8)
              .map(([v, n]) => (
                <p key={v}>
                  {v} · {n}
                </p>
              ))}
          </article>
        ))}
      </div>
      <h2>Verlauf im Zeitraum</h2>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart
          data={counts(values.map((v) => v.date))
            .sort()
            .map(([d, n]) => ({ day: german(d), Anzahl: n }))}
        >
          <XAxis dataKey="day" />
          <YAxis allowDecimals={false} />
          <Tooltip />
          <Bar dataKey="Anzahl" fill="#78a58a" />
        </BarChart>
      </ResponsiveContainer>
    </>
  );
}
