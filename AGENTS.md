# Entwicklung von BoxBande

Im Stammverzeichnis arbeiten. Nutzertexte und Dokumentation sind deutsch. Node.js 24, App Router und striktes TypeScript verwenden. Produktionsdaten ausschließlich in privaten Vercel Blobs speichern. Keine alternativen Datenbanken, Auth-Dienste, Analytics oder E-Mail-Dienste hinzufügen.

Jede neue Schreibroute prüft Origin, Sitzung, Berechtigung und Eingaben. Familienpfade aus der aktuellen Benutzerzuordnung bilden. Neue Dokumente ohne Überschreibrecht anlegen, Änderungen und Löschungen an ETags binden. Änderungen an Schemas mit Wiederherstellung und älteren Daten testen.

Persönliche Schlüssel, Sitzungscookies, vollständige KI-Prompts und Fotos niemals protokollieren. Für Tests ausschließlich synthetische Daten und den isolierten Testadapter verwenden. Vor Übergabe Typecheck, ESLint, Vitest, Playwright und Produktionsbuild ausführen. Neue Produktgrenzen in der passenden Dokumentation festhalten.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
