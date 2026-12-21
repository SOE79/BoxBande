# Installation und lokale Prüfung

1. Repository klonen und dessen Stammverzeichnis öffnen.
2. Node.js 24 verwenden und `npm ci` ausführen.
3. Für echten Betrieb `.env.example` nach `.env.local` kopieren. Einen eigenen privaten Entwicklungs-Blob-Store anbinden und die Werte gemäß [Vercel-Einrichtung](VERCEL_SETUP.md) setzen. Niemals den Produktionstoken für Tests verwenden.
4. `npm run dev` starten. Die vollständige lokale Origin in `NEXT_PUBLIC_APP_URL` eintragen. Secure-Cookies erfordern HTTPS oder einen Browser, der localhost als sicheren Kontext unterstützt.
5. Für den Produktionsbetrieb `npm run build` und `npm start` ausführen. Der Build benötigt keine Runtime-Secrets.

## Qualitätsprüfungen

```sh
npm run typecheck
npm run lint
npm test
npx playwright install chromium
npm run e2e
npm run build
```

Der Browserlauf startet selbst einen Next-Entwicklungsserver auf localhost:3127. Der lokale Testadapter hält ausschließlich synthetische Daten im Arbeitsspeicher. Ein installiertes Chromium lässt sich mit `CHROMIUM_PATH=/pfad/zu/chromium npm run e2e` wählen. Produktionsbuilds und Vercel verwenden immer das offizielle Blob-SDK. Die Tests rufen keine KI-Anbieter auf.

## Smartphone

Die HTTPS-Adresse öffnen und einloggen. In Safari auf iOS über „Teilen“ und „Zum Home-Bildschirm“ installieren. In Chrome auf Android „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen. Für die Offline-Hinweisseite die App zuvor einmal online öffnen. Private Daten bleiben beim Server.
