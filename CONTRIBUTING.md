# Mitwirken an Modern-HI-Tier

Danke, dass du helfen willst! Für alle Beteiligten gilt der [Verhaltenskodex](CODE_OF_CONDUCT.md).

## Fehler und Ideen melden

- Sieh zuerst die [vorhandenen Issues](https://github.com/samuel-erb/Modern-HI-Tier/issues) durch, dann
  [eröffne ein neues](https://github.com/samuel-erb/Modern-HI-Tier/issues/new/choose).
- Issues sind öffentlich. Gib nie PINs, echte Ohrmarken, Betriebsnummern, Namen oder Adressen an, auch nicht auf Bildern.
- Melde Sicherheitsprobleme [vertraulich](SECURITY.md), nicht als Issue.

## Code ändern

Eröffne für größere Änderungen bitte zuerst ein Issue, damit wir uns über den Weg einig sind, bevor du Zeit investierst.

Du brauchst [Node.js](https://nodejs.org/) 24 und Google Chrome. Die Tests stellen HI-Tier nach und brauchen keinen Zugang:

```sh
npm install
npm run check
```

Ein paar Regeln:

- Ein Thema pro Pull Request, mit Tests für geändertes Verhalten.
- Code, Kommentare und Dateinamen sind englisch. Oberfläche, Dokumentation und Commit Messages sind deutsch.
- HTML und CSS von HI-Tier bleiben unverändert. Die App liegt in einem eigenen Bereich darüber.
- Keine Funktion geht verloren: Was die App nicht kann, bleibt über die klassische Ansicht erreichbar.
- Alles steckt in einer Datei. Die App lädt nichts von anderen Domains nach.
- Die App bleibt [barrierefrei](ACCESSIBILITY.md) bedienbar, auch am Handy.
- Probiere Meldungen nur in der [Testdatenbank](https://www3.hi-tier.de/HitTest/login.asp) aus und storniere sie danach.
- Im Repo stehen nur erfundene Daten. `npm run check:privacy` findet Ohrmarken und Betriebsnummern, aber keine Namen oder Adressen.
- Was Nutzer bemerken, kommt in den Abschnitt `[Unreleased]` von [CHANGELOG.md](CHANGELOG.md) und bei Bedarf ins README.
- Sieht die App danach anders aus, erneuert `npm run images` die Bilder des README.

Beiträge erscheinen unter der [MIT-Lizenz](LICENSE).
