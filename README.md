# HI-Tier neu

Version 0.22.0

Eine neue Oberfläche für das HI-Tier-Meldeprogramm V.1 (`https://www3.hi-tier.de/HitCom/`). Sie läuft als Userscript im
Browser und verändert das Original-HTML nicht. Es gibt keinen eigenen Server.

Inoffizielles Projekt, nicht mit HI-Tier oder dem Bay. StMELF verbunden.

## Stand

Im Aufbau. Anmeldung, Navigation, Suche, Funktionsübersicht, Einstellungen, „Heute“, Bestand, Einzeltier, Zugang, Abgang, Geburt, Tod, Export, Nachbestellen von Ohrmarken, die Nullmeldung für Antibiotika, der Tierbestand für Arzneimittel, die Gesundheit mit Befunden, Impfungen und Betriebsstatus sowie Betriebsdaten, Vollmachten, Angaben zum Betrieb, Adressen von Ämtern, Meldungen aus einer Datei und das Scannen von Ohrmarken mit der Handykamera sind da. Die übrigen Funktionen
öffnen noch die klassische Ansicht. Die nächsten Schritte stehen in [docs/PLAN.md](docs/PLAN.md).

## Entwickeln

Voraussetzung ist Node.js 24.

| Befehl | Zweck |
| --- | --- |
| `npm install` | Abhängigkeiten installieren |
| `npm run check` | Typen, Tests, Datenschutzprüfung, Build und Browsertests (braucht Google Chrome) |
| `npm run build` | `dist/hi-tier.user.js` erzeugen |
| `npm run build:probe` | Machbarkeitsprobe `dist/hi-tier-probe.user.js` erzeugen |

Zum Ausprobieren `dist/hi-tier.user.js` in Tampermonkey oder Userscripts (Safari) einfügen.

Jeder Versions-Tag löst auf GitHub Prüfung, Build und Release aus. Die neueste Version:
[hi-tier.user.js](https://github.com/samuel-erb/Modern-HI-Tier/releases/latest/download/hi-tier.user.js)

## Datenschutz

Echte Ohrmarken, Betriebsnummern, Namen und Adressen gehören nicht ins Repo. `npm run check:privacy` erkennt Ohrmarken und
Betriebsnummern, aber keine Namen oder Adressen. Erlaubte Testnummern stehen in `scripts/privacy.mjs`.

## Tech Stack

TypeScript, React, Vite mit `vite-plugin-monkey`, Vitest, Playwright.

## Lizenz

[MIT](LICENSE)

## Changelog

Siehe [CHANGELOG.md](CHANGELOG.md).
