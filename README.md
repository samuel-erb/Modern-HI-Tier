<div align="center">

# Modern-HI-Tier

**Das Meldeprogramm von HI-Tier, neu gedacht für Stall, Büro und Handy**

[![Release](https://img.shields.io/github/v/release/samuel-erb/Modern-HI-Tier?style=flat-square&color=ffc91f&labelColor=16241f)](https://github.com/samuel-erb/Modern-HI-Tier/releases/latest) [![Lizenz](https://img.shields.io/badge/Lizenz-MIT-7ccba2?style=flat-square&labelColor=16241f)](LICENSE) [![Browser](https://img.shields.io/badge/Chrome%20%7C%20Safari-Mac%20%7C%20iPhone-ddebe4?style=flat-square&labelColor=16241f)](#installation) [![TypeScript](https://img.shields.io/badge/geschrieben%20in-TypeScript-1f6b4a?style=flat-square&labelColor=16241f)](package.json)

[Installation](#installation) · [Erste Schritte](#erste-schritte) · [Funktionen](#funktionen) · [Datenschutz](#datenschutz) · [Changelog](CHANGELOG.md)

<img src="docs/images/herd.png" width="900" alt="Bestand mit zehn Tieren, jedes als gelbe Ohrmarke mit Alter, Rasse und letzter Kalbung">

</div>

Modern-HI-Tier legt sich als eigene App über das Meldeprogramm V.1 (`www3.hi-tier.de/HitCom/`), von der Anmeldung an. Auch
`www.hi-tier.de` führt direkt dorthin. Es läuft
als Userscript im Browser, ohne eigenen Server. Die Originalseite bleibt unverändert und ist jederzeit einen Klick entfernt.

| Modern-HI-Tier | Was du davon hast |
|---|---|
| **Denkt vom Tier aus** | Tier öffnen, dann Geburt, Abgang oder Tod melden. Die Ohrmarke ist schon eingetragen. |
| **Scannt Ohrmarken** | Die [Handykamera](#am-handy) liest den Strichcode, öffnet das Tier oder trägt das Kalb ein |
| **Zeigt, was ansteht** | Offene Vorgänge, letzte und verspätete Meldungen und Neuigkeiten auf einer Seite |
| **Fragt vor dem Senden** | Jede Meldung steht erst zur Prüfung da, danach kommt die Antwort von HI-Tier |
| **Kennt deine Rassen** | Nur die Rassen deines Betriebs statt rund 100 Einträge |
| **Findet alles** | Die Suche kennt Tiere, Funktionen und auch die alten Namen |
| **Lässt nichts weg** | Was noch nicht neu gebaut ist, öffnet die klassische Ansicht |

Version 0.30.1. Entwurf und Fortschritt stehen in [docs/PLAN.md](docs/PLAN.md).

> Inoffizielles Projekt, nicht mit HI-Tier oder dem Bay. StMELF verbunden. Gebaut für Rinderhalter. Die Meldeabläufe sind in
> der öffentlichen Testdatenbank erprobt, nur das Nachbestellen von Ohrmarken ließ sich dort nicht abschließen. Prüfe jede echte Meldung vor dem Senden selbst.

## Installation

### Chrome

1. [Tampermonkey](https://www.tampermonkey.net/) installieren.
2. In Chrome unter `chrome://extensions` bei Tampermonkey auf **Details** gehen und **Nutzerskripts zulassen** einschalten.
3. [hi-tier.user.js](https://github.com/samuel-erb/Modern-HI-Tier/releases/latest/download/hi-tier.user.js) öffnen und
   **Installieren** wählen.

### Safari auf Mac und iPhone

1. [Userscripts](https://apps.apple.com/app/userscripts/id1463298887) installieren, öffnen und den Ordner für Scripts festlegen.
2. Die Erweiterung in den Einstellungen von Safari einschalten und für `hi-tier.de` erlauben.
3. [hi-tier.user.js](https://github.com/samuel-erb/Modern-HI-Tier/releases/latest/download/hi-tier.user.js) laden und in den
   Ordner aus Schritt 1 legen, am iPhone mit der App „Dateien“.

## Erste Schritte

1. [HI-Tier](https://www3.hi-tier.de/HitCom/login.asp) öffnen und wie gewohnt anmelden.
2. Unter **Einstellungen** die vorgeschlagenen Rassen übernehmen.
3. Unter **Tiere** ein Tier öffnen. Alles, was du dazu melden kannst, steht dort.

Zum Üben gibt es die [Testdatenbank](https://www3.hi-tier.de/HitTest/login.asp) von HI-Tier. Die App läuft dort genauso und zeigt
deutlich „Testdatenbank“ an.

## Funktionen

### Alles zu einem Tier

Alter, Kälber, letzte Kalbung, Lebenslauf und Untersuchungen auf einer Seite. Die Mutter und die Kälber sind verlinkt.

<img src="docs/images/animal.png" width="800" alt="Seite eines Tiers mit großer Ohrmarke, Daten, Meldeknöpfen und Lebenslauf">

### Am Handy

Im Stall den Strichcode der Ohrmarke scannen: Das Tier geht auf, und bei einer Geburt ist die Ohrmarke des Kalbs eingetragen.

<img src="docs/images/phone-today.png" width="260" alt="Heute am Handy mit dem Knopf Ohrmarke scannen"> <img src="docs/images/phone-herd.png" width="260" alt="Bestand am Handy"> <img src="docs/images/phone-birth.png" width="260" alt="Geburt melden am Handy">

### Melden

Geburt, Zugang, Abgang, Tod oder Verlust, Export und das Nachbestellen von Ohrmarken. Bei einer Geburt schlägt die App die nächste freie
Ohrmarke vor und zeigt zur Auswahl der Mutter alle Tiere im gebärfähigen Alter, sortiert nach der letzten Kalbung. Beim Tippen einer Ohrmarke
schlägt die App passende Tiere aus dem Bestand vor. Einen Abgang meldest du auch für mehrere Tiere
auf einmal. Meldungen aus einer Datei prüft und sendet die App ebenfalls.

### Arzneimittel, Gesundheit und Betrieb

- **Arzneimittel:** Nullmeldung für Antibiotika, Tierbestand und Veränderungen
- **Gesundheit:** Befunde, Impfungen, Status der Tiere und des Betriebs
- **Betrieb:** Stammdaten, Vollmachten, Produktionsrichtung, Datenfreigabe und Adressen von Ämtern

### So, wie du es brauchst

Helle oder dunkle Farben, drei Schriftgrößen und große Tasten für den Stall. Auch das Mindestalter
für die Auswahl der Mutter stellst du ein. Deine Einstellungen sicherst du als Datei und nimmst sie
auf ein anderes Gerät mit.

## Datenschutz

- Die App spricht nur mit HI-Tier. Es gibt keinen eigenen Server und kein Tracking.
- Deine PIN geht direkt an HI-Tier und wird nicht gespeichert.
- Einstellungen bleiben auf deinem Gerät.
- Angefangene Meldungen bleiben nur im geöffneten Tab und werden beim Abmelden gelöscht.
- Für Updates fragt die Browsererweiterung bei GitHub nach, ohne Daten aus HI-Tier.

## Entwickeln

Voraussetzung sind [Node.js](https://nodejs.org/) 24 und Google Chrome.

```sh
npm install
npm run check    # Typen, Tests, Datenschutzprüfung, Build und Browsertests
npm run build    # erzeugt dist/hi-tier.user.js
npm run images   # erzeugt die Bilder dieser Seite aus erfundenen Daten
```

Jeder Versions-Tag löst auf GitHub Prüfung, Build und Release aus.

## Mitmachen

[Fehler, Barrieren und Ideen](https://github.com/samuel-erb/Modern-HI-Tier/issues/new/choose) sind willkommen. Bitte keine echten
Ohrmarken, Betriebsnummern, Namen oder Adressen eintragen, auch nicht auf Bildern. Wie du mitentwickelst, steht in
[CONTRIBUTING.md](CONTRIBUTING.md), was die App für [Barrierefreiheit](ACCESSIBILITY.md) tut, auf einer eigenen Seite.
Schwachstellen bitte [vertraulich melden](SECURITY.md).

## Unterstützen

Wenn dir Modern-HI-Tier hilft, kannst du die Entwicklung unterstützen:

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/samuelerb)

## Lizenz

[MIT](LICENSE)
