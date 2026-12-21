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
