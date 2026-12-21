# BoxBande

Privater Brotdosen-Assistent für Kindergarten- und Schulfamilien. In der Tagesansicht lässt sich ein Rezept in die eigene Dose übernehmen. Die Rückmeldung pro Lebensmittel wird im Tagebuch direkt beim Auswählen gespeichert.

## Start

Node.js 24 und npm verwenden. `npm ci`, `npm run build` und `npm start` starten die Produktionsfassung. Ohne Laufzeitkonfiguration zeigt BoxBande die Einrichtungsseite. Für einen isolierten Probelauf mit synthetischen Konten siehe [Installation](docs/INSTALLATION.md).

## Funktionsbereiche

- **Heute und Tagebuch** zeigen geplante und gepackte Dosen, Kamera- und Galerieaufnahmen, Favoriten, Kalender und Lebensmittelrückmeldungen.
- **Ideen** enthält 30 redaktionelle Rezepte mit eigens generierten Bildmotiven, Zutatenmengen und Transporthinweisen. Private Rezepte und redaktionelle Entwürfe haben getrennte Speicherbereiche.
- **Woche und Einkauf** planen mehrere Kinder, berücksichtigen Ausschlüsse, tauschen Tage, rechnen Mengen um und erhalten manuelle Ergänzungen.
- **Auswertung** zeigt Zeitaufwand, Rückmeldungen und eingepackte Lebensmittel für das ausgewählte Kind.
- **Einstellungen** verwalten Sitzungen, Passwort, optionale persönliche OpenRouter-Zugangsdaten und Budgets.
- **Administration** verwaltet Benutzer, Familienzuordnungen, redaktionelle Freigaben, Kategorien und Familiensicherungen.

## Betrieb und Entwicklung

[Installation](docs/INSTALLATION.md) · [Vercel einrichten](docs/VERCEL_SETUP.md) · [Sicherheit](docs/SECURITY.md) · [Architektur](docs/ARCHITECTURE.md) · [Persönliche KI](docs/AI_SETUP.md) · [Sicherung](docs/BACKUP.md) · [Ausbau und Grenzen](docs/ROADMAP.md)

Die Produktion benötigt ausschließlich Next.js auf Vercel und einen privaten Vercel Blob Store. Ein lokaler Testadapter bedient ausschließlich automatisierte Testläufe. Keine Kontodaten, Kundendaten oder Schlüssel gehören ins Repository.

## Dateien im Repository

| Bereich | Einstieg |
| --- | --- |
| App, Anmeldung und Navigation | `app/page.tsx`, `app/layout.tsx`, `components/access.tsx`, `components/workspace.tsx` |
| Design, Formulare und Statistik | `app/globals.css`, `components/editor.tsx`, `components/stats.tsx`, `components/ui/button.tsx`, `components.json` |
| Vercel Functions | `app/api/` mit Auth, Familiendaten, Einstellungen, Fotos, Sicherung, Administration und KI |
| Authentifizierung und Speicherung | `lib/auth.ts`, `lib/storage.ts`, `lib/records.ts`, `lib/model.ts` |
| Regelwerk und Katalog | `lib/planning.ts`, `lib/weeks.ts`, `lib/seeds.json`, `public/art/` |
| Persönliche KI und Admin-Oberfläche | `lib/ai.ts`, `components/account.tsx` |
| Installation auf Mobilgeräten | `public/manifest.webmanifest`, `public/sw.js`, `public/offline.html`, `public/icons/` |
| Vollständige Store-Sicherung | `scripts/backup.mjs` |
| Automatisierte Prüfungen | `tests/core.test.ts`, `tests/browser/family.spec.ts`, `tests/blob.ts` |
| Projektbetrieb | `.env.example`, `docs/`, `AGENTS.md`, `CHANGELOG.md` |
