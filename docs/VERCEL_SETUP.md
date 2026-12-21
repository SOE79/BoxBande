# BoxBande auf Vercel einrichten

1. Im Vercel-Dashboard ein Projekt aus `SOE79/BoxBande` importieren. Framework Next.js, Root Directory Repository-Stamm, Node.js 24.x. Der Build-Befehl ist `npm run build`.
2. Im Projekt **Storage → Create Database/Store → Blob** wählen. Im Dialog **Private** als Zugriff festlegen und den Store mit dem Projekt verbinden. In manchen Dashboard-Versionen befindet sich „Connect Project“ direkt im Store. Vor Bestätigung Tarif, Kontingent und Kosten im eigenen Konto prüfen. Bei einem kostenpflichtigen Angebot abbrechen. Für Preview-Deployments separate Testdaten verwenden.
3. Unter **Settings → Environment Variables** die Produktionswerte setzen. Der verbundene Store stellt `BLOB_READ_WRITE_TOKEN` bereit. Keine Secrets mit `NEXT_PUBLIC_` beginnen lassen.
4. Deployen oder nach einer Variablenänderung erneut deployen. Die öffentliche HTTPS-Origin muss exakt zur verwendeten Produktionsdomain passen.
5. App öffnen. Bei einem leeren Store erscheint „Familie starten“. Einrichtungstoken, Anzeigenamen, E-Mail und ein mindestens zwölf Zeichen langes Passwort eingeben. Die einmalige Erstellung von `system/bootstrap.json` entscheidet bei parallelen Anfragen über das erste Konto.
6. Nach erfolgreicher Anmeldung `INITIAL_SETUP_TOKEN` in Vercel entfernen und erneut deployen. Das Bootstrap-Dokument **beibehalten**. Ein neuer Store ist eine neue Installation.
7. Unter „Mehr → Administration“ weitere Benutzer anlegen. „Meine Familie“ teilt Kinder, Tagebuch, Fotos und Plan. Startpasswörter persönlich übermitteln. Das Familienmitglied ändert sein Passwort unter Einstellungen.

| Variable               | Wert oder Zweck                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------ |
| BLOB_READ_WRITE_TOKEN  | Token des verbundenen privaten Stores                                                |
| AUTH_SECRET            | Mindestens 32 zufällige Zeichen für die Sitzungssignatur                             |
| API_KEY_ENCRYPTION_KEY | Optional. 32 zufällige Bytes in Base64, für die Verschlüsselung persönlicher KI-Keys |
| INITIAL_SETUP_TOKEN    | Zufallswert nur bis zum Abschluss der Ersteinrichtung                                |
| NEXT_PUBLIC_APP_URL    | Kanonische Origin, z. B. https://boxbande.example                                    |
| ALLOW_PUBLIC_SIGNUP    | false. Die Anwendung besitzt keine öffentliche Registrierung.                        |
| AI_FEATURES_ENABLED    | true erlaubt die persönliche KI-Einrichtung, false deaktiviert Anbieteraufrufe       |

Für **jeden Schlüssel einzeln** lokal `openssl rand -base64 32` ausführen. Den jeweils neuen Wert direkt in die entsprechende Vercel-Variable und in die eigene sichere Betriebsdokumentation übernehmen. Persönliche OpenRouter-Keys werden nach der Anmeldung im Benutzerkonto hinterlegt.

Erster Funktionstest im echten Store: Kind mit Spitznamen anlegen, Dose speichern, aus zweiter Sitzung lesen, Testfoto hochladen und abgemeldet auf den Fotopfad zugreifen. Abgemeldet muss der Zugriff verweigert werden.

[Private Vercel Blobs](https://vercel.com/docs/vercel-blob/private-storage) · [Blob-SDK](https://vercel.com/docs/vercel-blob/using-blob-sdk) · [Next.js auf Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs)
