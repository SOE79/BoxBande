# Architektur

Die Next.js-App verwendet App Router und Node.js Route Handler. React-Komponenten senden gleichursprüngliche Requests. Zod prüft Eingaben auf dem Server. Die Zugriffsgrenze liegt in der Route und der daraus abgeleiteten Repository-Adressierung. Die Oberfläche trifft keine verbindliche Berechtigungsentscheidung.

## Datenmodell

| Pfad                                            | Inhalt                                                                       |
| ----------------------------------------------- | ---------------------------------------------------------------------------- |
| system/bootstrap.json                           | Einmalig belegtes Setup-Dokument mit erstem Konto bzw. Sperrmarker           |
| users/by-email/{digest}.json                    | Konto mit UUID, Passwort-Hash, Rolle und maßgeblicher Familienmitgliedschaft |
| users/{id}/settings.json                        | Persönliche Einstellungen                                                    |
| users/{id}/credentials/openrouter.json          | Verschlüsselter Schlüssel und KI-Einstellungen                               |
| users/{id}/usage/{JJJJ-MM}.json                 | Reservierungen und Nutzungsereignisse                                        |
| sessions/{hash}.json                            | Ablauffrist, Kontozuordnung, Sitzungsrevision                                |
| system/limits/{zeitfenster}/{hash}.json         | Instanzübergreifende Versuchszähler                                          |
| families/{id}/{bereich}/{id}.json               | Kinder, Tagebuch, Familienrezepte und Einkaufsartikel                        |
| families/{id}/weekly-plans/{kind}/{montag}.json | Fünf Tage für ein Kind, getrennte Revisionen je Tag                          |
| families/{id}/photos/{id}.webp                  | Autorisierte Familienfotos                                                   |
| catalog/                                        | Zentrale Rezeptänderungen, Kategorien und redaktionelle Bilder               |

Öffentlich mitgelieferte Startmotive und Rezepte sind App-Ressourcen. Alle hochgeladenen Daten liegen privat. Das Konto enthält genau eine gültige Familienmitgliedschaft. Bei jedem Request werden Sitzung und aktuelles Konto geprüft. Ein Familienwechsel erhöht die Sitzungsrevision.

## Nebenläufigkeit

`DocumentRepository` trennt JSON-Zugriff von Geschäftslogik. Der Vercel-Adapter liest mit `useCache:false`, erzeugt ohne Überschreibung, verwendet `ifMatch` bei Änderungen und paginiert Pfadlisten mit Cursor. Zählervorgänge aktualisieren nach einem Konflikt mit begrenzten Wiederholungen. Bei fachlichen Änderungen entscheidet die gelesene Revision. Ein Konflikt liefert HTTP 409. Tage einer Kind-Woche können durch eine einzelne bedingte Dokumentänderung getauscht werden. Deterministische IDs für Planpositionen und aggregierte Artikel ermöglichen Wiederholung.

Eine Wochenplanung über mehrere Kinder, das Erzeugen einer Einkaufsliste und der Import verändern mehrere Dokumente. Bei Fehlern kann ein Teil schon gespeichert sein. Nach Neuladen den Vorgang wiederholen und Konflikte prüfen. Die Familienansicht ist kein transaktionaler Snapshot. Jede gespeicherte Hülle enthält eine Schema-Version.

## Vorschläge

Erst ausgeschlossene Zutaten und bekannte Allergene prüfen. Danach bewertet der Algorithmus positive Rückmeldungen mit 35 %, Abwechslung mit 20 %, Zeit, Vorräte und gemeinsame Zutaten jeweils mit 15 %. Fehlende Rückmeldungen ergeben einen neutralen Wert. Mengen in kg/g und l/ml sind konvertierbar. Lebensmittel werden über normalisierte Namen abgeglichen. Zutatenetiketten, zusammengesetzte Produkte und nicht erfasste Synonyme erfordern manuelle Prüfung.

## Grenzen und Migration

Viele kleine Dokumente halten Änderungen getrennt, verursachen beim Laden einer Familie jedoch einzelne Leseoperationen. Mit wachsendem Tagebuch steigen Latenz und Blob-Zugriffe. Kamera-Uploads sind größenbegrenzt; jede Entschlüsselung und Bildverarbeitung läuft serverseitig. Für PostgreSQL die Repository-Implementierung austauschen, eindeutige Schlüssel und Revisionen beibehalten, Relationen und Transaktionen ergänzen und mit exportierten Beispieldatensätzen verifizieren. Im MVP läuft keine relationale Datenbank.
