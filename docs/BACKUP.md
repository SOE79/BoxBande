# Sicherung und Wiederherstellung

Administratoren öffnen Administration → Sicherung der Familiendaten. „Sicherung herunterladen“ erzeugt lokal eine JSON-Datei mit Schema-Version, Familienkennung, strukturierten Datensätzen und referenzierten Fotos. Die Datei enthält private Familieninhalte. Außerhalb des Repositorys verschlüsselt aufbewahren. Beim Export möglichst keine parallelen Änderungen vornehmen.

Zur Wiederherstellung in derselben Familie die Datei auswählen und „Wiederherstellen“ betätigen. Der Server prüft Version, Familienbindung, IDs und Zod-Schemas. Fotos werden separat geprüft, fehlende Dokumente ergänzt, identische Dokumente übersprungen. Ein abweichender bestehender Datensatz stoppt den Import. Es gibt keine automatische Überschreibung neuerer Änderungen. Nach einer Teilwiederherstellung kann dieselbe Datei erneut eingelesen werden. Bereits vorhandene zusätzliche Datensätze bleiben erhalten.

Die Familiensicherung umfasst keine Konten, Sitzungscookies, Passwort-Hashes, privaten API-Keys, Nutzungsabrechnung oder globale redaktionelle Dokumente. Freigegebene redaktionelle Rezepte können in der Detailansicht separat als JSON oder Markdown exportiert werden. Für eine vollständige Betriebswiederherstellung den **gesamten privaten Store** und die separat verwahrten Runtime-Secrets sichern. Der Familienimport ersetzt kein Store-Abbild. Eine Sicherung auf einem neuen, leeren Store erfordert zuerst die Wiederherstellung der passenden Konten/Familienkennungen. Strukturierte Importdaten pro Request sind auf 3,5 MB begrenzt.

## Vollständige Betriebssicherung

Auf einem vertrauenswürdigen Betreibergerät den Blob-Zugang über die Shell-Umgebung setzen. Die folgenden Befehle im Repository ausführen. Das Archiv außerhalb des Repositorys auf einem verschlüsselten Laufwerk ablegen.

```sh
npm run backup -- export /sicherer/pfad/boxbande.jsonl
npm run backup -- restore /sicherer/pfad/boxbande.jsonl
```

Der Export legt eine neue Datei mit Besitzerrechten 0600 an und überschreibt keine bestehende Sicherung. Er umfasst auch Konten, Mitgliedschaften, Einstellungen, verschlüsselte persönliche Anbieter-Keys, Nutzungsprotokolle sowie den redaktionellen Katalog. Abgelaufene oder aktive Sitzungen und kurzfristige Anmeldezähler werden ausgelassen. Passwörter liegen im Archiv als Hashes vor. Das Archiv selbst enthält lesbare Familieninhalte.

Für die Wiederherstellung zunächst den Token auf den privaten **Zielstore** setzen. Bevor die App an den Zielstore angebunden wird, prüft das Werkzeug Dateiformat, Vollständigkeit und Prüfsummen. Es legt nur fehlende Blobs an und stoppt bei abweichenden Inhalten. Den ursprünglichen API_KEY_ENCRYPTION_KEY separat sicher verwahren und am Ziel wieder setzen. Für AUTH_SECRET einen neuen Zufallswert verwenden. Während des Exports und Imports Schreibzugriffe unterbrechen. Ein mehrseitiger Blob-Export hat keine globale Momentaufnahme.
