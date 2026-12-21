# Sicherheit und Betrieb

Passwörter werden mit Argon2id verarbeitet. Ein signiertes Sitzungs-Cookie enthält eine zufällige Referenz. Im privaten Store liegt nur deren Hash als Pfad. Cookies verwenden HttpOnly, Secure, SameSite=Strict und den Host-Präfix. Nach sieben Tagen läuft die Sitzung ab. Beim Laden der Familiendaten nach einem Tag wird die Referenz erneuert. Passwortwechsel, administrativer Reset, Familienwechsel und Widerruf erhöhen die Kontorevision.

Alle schreibenden Browser-Endpunkte prüfen die Origin gegen die konfigurierte App-Adresse. Der Server leitet private Pfade aus der aktuellen Sitzung und dem geladenen Konto ab. Keine öffentliche Registrierung, kein Versand von Wiederherstellungsmails. Nur mit einer weiteren aktiven Administration kann das eigene letzte Administratorkonto ersetzt werden.

## Anmeldeversuche

Ein 15-Minuten-Zähler im privaten Blob-Store begrenzt Versuche je E-Mail und je Vercel-IP-Gruppe. Bedingte Writes gelten instanzübergreifend. Für größere Testgruppen oder Bot-Verkehr im Vercel-Dashboard unter Firewall eine Regel für POST auf /api/auth konfigurieren. Die Aktion Rate Limit oder Challenge und deren Tarifverfügbarkeit prüfen. Die Firewall kann unerwünschte Anfragen vor den Blob-Zugriffen abfangen.

## Bilder

Der Browser verkleinert Fotos. Der Server begrenzt Eingangsgröße und Pixelzahl, prüft das dekodierte Format und kodiert mit Sharp neu als WebP ohne Übernahme von EXIF- oder GPS-Daten. Geschützte Routen lesen direkt aus dem privaten Store. Private Antworten tragen no-store. Der Service Worker speichert nur die öffentliche Offline-Seite.

## Betriebspflege

Zugriff auf GitHub und Vercel mit MFA schützen. Alte abgelaufene Sitzungen und Rate-Limit-Zeitfenster lassen sich im privaten Store aufräumen. Bei einem Vorfall AUTH_SECRET austauschen und erneut deployen. Einen verschlüsselten persönlichen Anbieter-Key bei Verdacht außerdem beim Anbieter widerrufen. Den Master-Key nur nach gesicherter Migration bzw. mit anschließender Neueingabe aller persönlichen Keys wechseln.
