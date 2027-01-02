# Changelog

Das Format folgt [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [0.30.1] - 2027-01-02

### Fixed

- `https://www.hi-tier.de` führt immer zur neuen Anmeldung, auch über Links innerhalb von HI-Tier und beim Neuladen. Nur der Link „Startseite von HI-Tier“ auf der Anmeldeseite zeigt die Startseite.

## [0.30.0] - 2027-01-02

### Added

- Eigenes Symbol, eine gelbe Ohrmarke mit „H“: im Browser-Tab, für den Home-Bildschirm und am Computer links neben „HI-Tier“
- `https://www.hi-tier.de` öffnet direkt die neue Anmeldung. Die Startseite von HI-Tier bleibt über einen Link auf der Anmeldeseite erreichbar.

## [0.29.0] - 2027-01-02

### Added

- Ohrmarken haben eine eigene Auswahl für den Ländercode, voreingestellt ist DE. Eingefügte Ohrmarken bringen ihr Land selbst mit.

### Changed

- Am Handy öffnet sich für Ohrmarken die Zifferntastatur
- Die letzten Ziffern genügen auch bei Tieren mit ausländischer Ohrmarke

## [0.28.1] - 2027-01-02

### Fixed

- Am iPhone verdeckt die untere Leiste beim Tippen nicht mehr das Ende der Ohrmarkenliste. Solange die Tastatur offen ist, ist die Leiste ausgeblendet, und das Feld rückt für die Liste nach oben.
- Am Handy bleibt in Listen keine Zeile mehr grün, die nur berührt und nicht ausgewählt wurde

## [0.28.0] - 2027-01-02

### Added

- Beim Tippen einer Ohrmarke erscheint unter dem Feld eine scrollbare Liste mit passenden Tieren aus dem Bestand, samt Geschlecht und Geburtsdatum. Das gilt für Abgang, Tod oder Verlust, Export, Nachbestellung und die Mutter bei der Geburt. Für das Kalb stehen die offenen Ohrmarken zur Wahl.

### Changed

- Ein beim Abgang ausgewähltes Tier kommt sofort auf die Liste, ohne „Tier hinzufügen“

## [0.27.0] - 2027-01-02

### Added

- Einstellung „Mindestalter der Mutter“: Ab welchem Alter Tiere ohne Kalbung bei „Geburt melden“ zur Wahl stehen, von 12 bis 36 Monaten. Voreingestellt sind 18.

### Fixed

- Der Wischtest läuft jetzt auch auf den Rechnern von GitHub. Er hatte die Releases 0.25.1 bis 0.26.0 verhindert, deren Änderungen hier enthalten sind.

## [0.26.0] - 2027-01-02

### Changed

- „Geburt melden“ zeigt die möglichen Mütter in einem eigenen Fenster: alle weiblichen Tiere im Bestand, die schon gekalbt haben oder mindestens 18 Monate alt sind. Oben steht, wer am längsten nicht gekalbt hat, darunter folgen die Tiere ohne Kalbung nach Alter.

## [0.25.2] - 2027-01-02

### Fixed

- Zwei Browsertests scheiterten auf langsamen Rechnern und verhinderten das Release von 0.25.1. An der App selbst ändert sich nichts.

## [0.25.1] - 2027-01-02

### Fixed

- Die Seite von HI-Tier scrollt nicht mehr hinter der App. Sie ist ausgeblendet, solange die App offen ist, und kommt mit der klassischen Ansicht unverändert zurück.

## [0.25.0] - 2027-01-02

### Added

- „Geburt melden“ schlägt als Mutter die Kühe aus dem Bestand vor, die am längsten nicht gekalbt haben. Getippte Ziffern grenzen die Vorschläge ein. Kühe mit einer Kalbung in den letzten neun Monaten fehlen dort.

## [0.24.0] - 2027-01-02

### Added

- Der Lebenslauf eines Tiers zeigt auch seine Kalbungen, mit Links zu den Kälbern. Zwillinge stehen in einer Zeile.
- „Heute“ zeigt angefangene Meldungen unter „Noch nicht gesendet“

### Changed

- Angefangene Meldungen überstehen eine abgelaufene Sitzung und das Neuladen der Seite. Sie bleiben nur in diesem Tab und verschwinden beim Abmelden.
- Am Handy passt der Lebenslauf ohne seitliches Schieben auf den Bildschirm

### Removed

- Die eigene Liste „Kalbungen“ auf der Tierseite, weil alles im Lebenslauf steht

### Fixed

- Lehnt HI-Tier eine Meldung ab oder ist die Sitzung beim Senden abgelaufen, gehen die Angaben nicht mehr verloren

## [0.23.0] - 2027-01-01

### Changed

- Das Projekt und das Script heißen jetzt „Modern-HI-Tier“, in der App steht nur noch „HI-Tier“. Tampermonkey kann das umbenannte Script als neues anlegen, dann das alte „HI-Tier neu“ löschen und die Einstellungen aus einer Sicherung übernehmen.

## [0.22.0] - 2027-01-01

### Added

- Jede Version erscheint als Release auf GitHub. Das Script lässt sich von dort per Link installieren und verweist dorthin für Updates.

## [0.21.0] - 2027-01-01

### Added

- Dunkle Farben: unter „Einstellungen“ → „Darstellung“ wählbar, sonst richtet sich die App nach dem Gerät
- Tierliste nach der letzten Kalbung sortieren. Am Handy zeigt sie dann die Kalbung statt des Geburtsdatums.

### Changed

- Die zuletzt gewählte Reihenfolge der Tierliste bleibt gespeichert

## [0.20.1] - 2027-01-01

### Fixed

- Handy: Die App nutzt jetzt die Breite des Handys. Bisher erschien auf echten Handys die verkleinerte Computeransicht ohne den Knopf zum Scannen.
- Handy: „Zur neuen Ansicht“ ist in der klassischen Ansicht groß genug zum Antippen

## [0.20.0] - 2027-01-01

### Added

- Handy: „Ohrmarke scannen“ liest den Strichcode mit der Kamera und öffnet die Seite des Tiers. Bilder bleiben auf dem Gerät.
- Handy: im Geburtsformular die Ohrmarke des Kalbs scannen, die übrigen Eingaben bleiben erhalten
- Seite eines weiblichen Tiers: „Geburt melden“ mit eingetragener Mutter

### Fixed

- Melden aus Datei: Beim Stornieren und Ändern steht im Ergebnis nicht mehr „nicht gespeichert“

## [0.19.0] - 2027-01-01

### Added

- Melden: viele Zugänge, Abgänge, Todesfälle oder Exporte auf einmal aus einer CSV-Datei melden, ändern oder stornieren, mit Prüfung vorab, Vorlage und Ergebnis je Zeile
- Betrieb: Adressen von Veterinäramt, Regionalstelle und anderen Stellen, am Handy direkt zum Anrufen

### Changed

- Zwischenüberschriften sind kleiner als die Überschriften darüber

## [0.18.0] - 2027-01-01

### Added

- Betrieb: Produktionsrichtung ansehen und ändern
- Betrieb: erklären, welches Bestandsregister bei Kontrollen geprüft wird, mit dem Wortlaut von HI-Tier
- Betrieb: festlegen, wer Name, Adresse und Kontaktdaten sehen darf

### Fixed

- Kästchen zum Ankreuzen bleiben bei langen Texten gleich groß

## [0.17.0] - 2027-01-01

### Added

- Betrieb: Name, Adresse, Kontakt, Betriebstypen und Zuordnungen auf einen Blick
- Betrieb: Vollmachten ansehen, erteilen und widerrufen. Danach prüft die App in der Liste von HI-Tier, ob es geklappt hat
- Betrieb: zeigt auch, wer über andere Stellen Zugriff hat

### Fixed

- BVD-Status des Betriebs: Hinweise beginnen nicht mehr mit „Hinweise *1 -“

## [0.16.0] - 2027-01-01

### Added

- Gesundheit: Untersuchungsergebnisse mit Krankheit, Ergebnis, Probe und Methode
- Gesundheit: Impfungen einzelner Tiere und des ganzen Bestands
- Gesundheit: berechneter BVD-Status des Betriebs mit Datum und Hinweisen statt des Verweises auf die klassische Ansicht
- Suche: „Befund“, „geimpft“ oder „Betriebsstatus“ führt direkt zum passenden Teil

### Changed

- Gesundheit ist in Tiere, Befunde, Impfungen und Betrieb aufgeteilt. Jeder Teil lädt erst beim Öffnen und behält seine Auswahl
- Tierliste: Filter stehen am Computer auf einer Linie

## [0.15.0] - 2026-12-31

### Added

- Suche: findet Tiere über die letzten Ziffern der Ohrmarke
- Offene Vorgänge: Erklärung von HI-Tier zu jeder Regel statt nur der Nummer
- Meldungen: Anzeige „Schritt 2 von 3“, deutlicher Abschluss und „Weiteres Tier melden“

### Changed

- Stornieren ist rot und lässt sich mit „Nicht stornieren“ abbrechen
- Handy: Filter und Sortierung der Tierliste sind eingeklappt, die Tiere stehen weiter oben
- Der Bestand wird einmal geladen und bis zur nächsten Meldung, höchstens fünf Minuten, weiterverwendet
- „Weitere Funktionen“ zeigt nur noch, was nicht neu gebaut ist. Alle klassischen Seiten stehen unter „Alle Funktionen“
- Einzeln stehende Links sind mindestens 44 px hoch, Überschriften stehen näher an ihrem Abschnitt

## [0.14.1] - 2026-12-31

### Changed

- Laden ist jetzt deutlich zu sehen: drehender Ring und Platzhalter in Form der Liste, danach blendet der Inhalt ein
- Handy: „Mehr“ zeigt zuerst Arzneimittel, Gesundheit, Betrieb und Einstellungen, die lange Liste liegt dahinter
- Die Suche bietet die neuen Meldeformulare und Einstellungen zuerst an und kennzeichnet klassische Seiten

### Fixed

- Eingaben in Meldeformularen bleiben erhalten, wenn man das Formular verlässt, ebenso die Auswahl in der Tierliste
- Fehlt eine Angabe, springt das Formular zur ersten betroffenen Stelle
- Gesundheit: Tiere, die zweimal im Betrieb waren, führen nicht mehr zum Abbruch

## [0.14.0] - 2026-12-31

### Added

- Gesundheit: Tiere nach Ergebnis für BVD, BHV1, Leukose, Brucellose und Paratuberkulose, auffällige zuerst
- Gesundheit: Status des Betriebs auf einen Blick

## [0.13.0] - 2026-12-31

### Added

- Vom Tierarzt gemeldete Antibiotika je Halbjahr ansehen, mit Datum, Mittel, Zahl der Tiere, Menge und Behandlungstagen

### Changed

- Ohne gespeicherte Nutzungsart erklärt die App, warum Nullmeldung und Tierbestand fehlen

## [0.12.0] - 2026-12-31

### Added

- Tierbestand für Arzneimittel: zeigt je Nutzungsart den Vorschlag aus den eigenen Meldungen neben dem gespeicherten Bestand und übernimmt ihn nach Rückfrage

### Changed

- Das Halbjahr wird unter „Arzneimittel“ einmal für Nullmeldung und Tierbestand gewählt

## [0.11.1] - 2026-12-31

### Fixed

- Die Nullmeldung zeigte beim Öffnen „keine Nutzungsart gemeldet“, obwohl es welche gab. Jetzt lädt sie gleich das fällige Halbjahr.

## [0.11.0] - 2026-12-31

### Added

- Tierliste zeigt Alter, Zahl der Kalbungen und letzte Kalbung (am Handy nur das Alter), Kalbungen auch in der CSV-Datei
- Tierseite zeigt Alter, Zahl der Kälber und letzte Kalbung

## [0.10.0] - 2026-12-31

### Added

- Nullmeldung für Antibiotika je Halbjahr und Nutzungsart melden und stornieren, mit Hinweis auf die Frist

## [0.9.1] - 2026-12-31

### Fixed

- Gleichmäßige Abstände in der Prüfansicht der Meldungen
- Einheitliche Schreibweise der Zielländer beim Export

## [0.9.0] - 2026-12-31

### Added

- Tod oder Verlust und Export melden und stornieren
- Lehnt HI-Tier eine Nachbestellung ab, führt ein Link zum klassischen Formular, zum Beispiel für die Bestellung per Mail

## [0.8.0] - 2026-12-31

### Added

- Ohrmarke nachbestellen, direkt von der Seite des Tiers aus

## [0.7.0] - 2026-12-31

### Added

- Geburt melden schlägt die nächste freie Ohrmarke vor
- Beim Kalb genügen die letzten Ziffern einer offenen Ohrmarke

## [0.6.4] - 2026-12-31

### Fixed

- Eine gespeicherte Geburt wird nicht mehr als Fehler angezeigt
- Ist die Antwort von HI-Tier nicht eindeutig, sieht die App nach, ob die Meldung gespeichert oder storniert ist

## [0.6.3] - 2026-12-31

### Added

- Geburtsverlauf, Verbleib und Embryotransfer bei der Geburtsmeldung, wenn HI-Tier sie dem Betrieb anbietet

### Fixed

- Auswahl von Einling bis Vierling wird im echten Formular erkannt
- „Weiteres Kalb melden“ übernimmt keine Angaben mehr, die nur zum vorigen Kalb gehören

## [0.6.2] - 2026-12-31

### Fixed

- Geburt melden funktioniert auch bei Betrieben, die HI-Tier nach Einling, Zwilling, Drilling oder Vierling fragt
- Angaben eines früheren Versuchs, die HI-Tier im Formular vorausfüllt, werden nicht mehr mitgesendet
- Eine nicht lesbare Antwort nach dem Senden gilt als unklar statt als Fehlschlag, die App sucht dann nach der Meldung

## [0.6.1] - 2026-12-31

### Fixed

- Geburt melden fragt „Mehrling“ immer ab, weil HI-Tier die Meldung sonst ablehnt

## [0.6.0] - 2026-12-31

### Added

- Geburt melden, mit eigenen Rassen, Prüfung vor dem Senden und Warnung bei unpassender Mutter
- Geburten unter „Zuletzt gemeldet“ stornieren

## [0.5.0] - 2026-12-31

### Added

- Zugang und Abgang melden, für ein oder mehrere Tiere, mit Prüfung vor dem Senden und Ergebnis je Tier
- Tiere im Bestand auswählen und gemeinsam als Abgang melden
- Zugänge und Abgänge unter „Zuletzt gemeldet“ stornieren und neu melden
- Warnung, wenn ein Tier nicht zum Bestand oder zum Datum passt

## [0.4.0] - 2026-12-31

### Added

- „Heute“ zeigt offene Vorgänge, letzte Meldungen mit Hinweis auf verspätete und Neuigkeiten
- Die Suche öffnet zu einer vollständigen Ohrmarke direkt das Tier

### Changed

- Die Suche führt zu den neuen Ansichten, wo es sie gibt

## [0.3.0] - 2026-12-31

### Added

- Kalbungen auf der Seite weiblicher Tiere, mit Sprung zum Kalb

### Changed

- Fehlende Angaben zum Tier erscheinen als „unbekannt“ statt leer
- Adressen von Tierseiten verstehen jede Schreibweise der Ohrmarke

## [0.2.0] - 2026-12-31

### Added

- Bestand mit Suche nach Ohrmarke, Filter nach Geschlecht und Rasse, Reihenfolge und Export als CSV
- Einzeltier mit Lebenslauf, Gesundheitsstatus im Klartext, Mutter und Kälbern im Bestand

### Fixed

- Vorleseprogramme lesen bei Ohrmarken wieder „Ohrmarke“ vor

## [0.1.0] - 2026-12-31

### Added

- Einstellungen, je Betrieb auf dem Gerät gespeichert, mit Sicherung als Datei
- „Meine Rassen“ mit Vorschlag aus dem Bestand, Standardrasse und Suche in der amtlichen Liste
- Schriftgröße in drei Stufen und große Tasten für den Stall

### Fixed

- Echtbetrieb und Testdatenbank verwenden nicht mehr dieselben Sitzungsdaten im Browser

## [0.0.5] - 2026-12-31

### Fixed

- Umlaute erscheinen auch dann richtig, wenn der Script-Manager den Zeichensatz der Datei falsch errät
- Abfragen erhalten immer das ausgefüllte Formular, auch wenn dieselbe Seite mehrmals hintereinander gebraucht wird

## [0.0.4] - 2026-12-31

### Added

- Neue Anmeldung, auch für Mitbenutzer, mit wählbarer Zeit bis zur automatischen Abmeldung. Die PIN wird nicht gespeichert
- Warnung zwei Minuten vor Ablauf der Sitzung, mit „Angemeldet bleiben“
- Abmelden beendet auch die REST-Sitzung
- Datenzugriff auf V.1-Seiten und REST mit deutschen Fehlertexten

## [0.0.3] - 2026-12-31

### Fixed

- App und Probe laufen auf allen Servern des Meldeprogramms (`www`, `www1` bis `www4`), nicht mehr nur auf `www3`

## [0.0.2] - 2026-12-31

### Added

- App-Hülle: Navigation nach Bereichen, Suche mit ⌘K oder Strg+K auch über alte Namen, „Alle Funktionen“ und Wechsel zur
  klassischen Ansicht
- Unterstützung der öffentlichen Testdatenbank unter `/HitTest/`, in der App gekennzeichnet
- Browsertests gegen eine nachgestellte HI-Tier-Seite, ohne Anfragen ins Netz
- Funktionskatalog: jede Seite des Meldeprogramms V.1 mit ihrem Platz in der neuen App
- Verzeichnis aller Formulare und Felder von V.1 in `docs/v1/`
- Beispielantworten von 24 Abfragen als anonymisierte Testdaten
- Machbarkeitsprobe für Anzeige, Schriften, V.1-Abruf und REST-Login
- Designsystem mit Ohrmarke, Feldern, Auswahl, Tabelle und Dialog, geprüft auf Kontrast und Tastaturbedienung
- MIT-Lizenz

### Changed

- Dateinamen, Code und Kommentare auf Englisch umgestellt

## [0.0.1] - 2026-12-31

### Added

- Projektgerüst für das Userscript mit React, Vite und Vitest
- Einbindung in einen eigenen Shadow-DOM-Bereich, ohne das Original-HTML zu verändern
- Prüfung, die Ohrmarken und Betriebsnummern im Repo erkennt
- Anforderungen, Systemdesign und Arbeitsschritte in `docs/PLAN.md`

[Unreleased]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.30.1...HEAD
[0.30.1]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.30.0...v0.30.1
[0.30.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.29.0...v0.30.0
[0.29.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.28.1...v0.29.0
[0.28.1]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.28.0...v0.28.1
[0.28.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.27.0...v0.28.0
[0.27.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.26.0...v0.27.0
[0.26.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.25.2...v0.26.0
[0.25.2]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.25.1...v0.25.2
[0.25.1]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.25.0...v0.25.1
[0.25.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.24.0...v0.25.0
[0.24.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.23.0...v0.24.0
[0.23.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.22.0...v0.23.0
[0.22.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.21.0...v0.22.0
[0.21.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.20.1...v0.21.0
[0.20.1]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.20.0...v0.20.1
[0.20.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.19.0...v0.20.0
[0.19.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.18.0...v0.19.0
[0.18.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.17.0...v0.18.0
[0.17.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.16.0...v0.17.0
[0.16.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.15.0...v0.16.0
[0.15.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.14.1...v0.15.0
[0.14.1]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.14.0...v0.14.1
[0.14.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.11.1...v0.12.0
[0.11.1]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.11.0...v0.11.1
[0.11.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.9.1...v0.10.0
[0.9.1]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.9.0...v0.9.1
[0.9.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.6.4...v0.7.0
[0.6.4]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.6.3...v0.6.4
[0.6.3]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.6.2...v0.6.3
[0.6.2]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.6.1...v0.6.2
[0.6.1]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.6.0...v0.6.1
[0.6.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.0.5...v0.1.0
[0.0.5]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.0.4...v0.0.5
[0.0.4]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.0.3...v0.0.4
[0.0.3]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.0.2...v0.0.3
[0.0.2]: https://github.com/samuel-erb/Modern-HI-Tier/compare/v0.0.1...v0.0.2
[0.0.1]: https://github.com/samuel-erb/Modern-HI-Tier/releases/tag/v0.0.1
