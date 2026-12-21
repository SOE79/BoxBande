# Persönliche KI mit OpenRouter

Die Kernfunktionen arbeiten ohne KI. Mit aktivierter Serverfunktion und gesetztem Master-Key unter Einstellungen → Künstliche Intelligenz den persönlichen OpenRouter-Key eingeben, Modell-ID hinterlegen und speichern. „Verbindung testen“ prüft den Key am festen Anbieter-Endpunkt. Ein Speichern löst keine Generierung aus.

Der Server verschlüsselt den Schlüssel mit AES-256-GCM, neuem 96-Bit-Nonce und Zusatzdaten aus Benutzer-ID, Provider und Version. Die Version steht im Datensatz. Der Browser erhält nach dem Speichern nur Status, Einstellungen und Nutzungsdaten. Ersetzen verwendet eine neue Verschlüsselung. „Schlüssel löschen“ entfernt die Konfiguration. Die bisherige Nutzung bleibt für die Kostenübersicht erhalten.

## Kosten

OpenRouter rechnet Modellkosten in USD ab. Für das EUR-Limit gilt der explizit angezeigte und editierbare Budgetkurs. Er ist eine Rechengröße, kein Live-Devisenkurs. Ein aktives Budget erfordert eine verifizierbare Preisobergrenze anhand des aktuellen Modellkatalogs. Unbekannte Preisfelder, nicht eindeutig kalkulierbare Zuschläge oder fehlende Preise blockieren den Aufruf. Kontextobergrenze und maximal 800 Ausgabetoken bestimmen die konservative Reservierung. Ein Limit von 0 erlaubt lediglich kalkulierbare kostenlose Anfragen. Ohne Limit sind reale Kosten möglich.

Ein bedingter Schreibvorgang reserviert vor dem Anbieteraufruf. Der Server setzt Anbieter-Preisbeschränkungen, protokolliert Modell, Funktion, Zeitpunkt, Status und gemeldete Token/Kosten. Geschätzte Obergrenze und gemeldete USD-Kosten werden getrennt angezeigt. Bei unklarer Abrechnung bleibt eine Reservierung bestehen. Die Nutzungsansicht enthält weder Fotos noch vollständige Prompts.

## Datenübertragung

Jeder Aufruf erfordert eine ausdrückliche Aktion. Übermittelt werden die gewählte Funktion, eingegebene Zutaten, die Ausschlussliste des gewählten Kinderprofils und bei Einwilligung ausgewählte Familienfotos. Ohne ausgewähltes Kind gelten die kombinierten Ausschlüsse der Familie. Keine Namen in das Zutatenfeld eingeben. Bildantworten und Rezeptideen sind Entwürfe. Zutaten, Ausschlüsse und Angaben selbst prüfen und vor der Übernahme bearbeiten. Eine Anbieter-Abstraktion kapselt OpenRouter. Weitere Anbieter sind nicht aktiviert.

[OpenRouter API](https://openrouter.ai/docs/api/reference/overview) · [Modellkatalog](https://openrouter.ai/docs/api/api-reference/models/get-models)
