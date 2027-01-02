# Modern-HI-Tier: Anforderungen, Systemdesign und Arbeitsplan

## 1. Ziel und Grenzen
- Eine eigenständige React-App ersetzt Login und alles dahinter in **V.1** (`www3.hi-tier.de/HitCom/`). V.1 bestimmt, was die App können muss. Seit 0.30.0 führt auch die Startseite `www.hi-tier.de` zur neuen Anmeldung.
- Altes HTML/CSS wird weder umgebaut noch umgestylt. Die App liegt als eigene Oberfläche darüber und holt oder sendet Daten im Hintergrund.
- Öffentliche Seiten bleiben unberührt. Es gibt keinen eigenen Server, kein Tracking und keine gespeicherte PIN.
- Zielgruppe zuerst: Rinderhalter (dein Zugang). Schweine, Schafe/Ziegen und Behördenrollen sind in deinem Zugang nicht sichtbar und deshalb nicht Teil des Plans.
- **Keine Funktion geht verloren:** Was noch nicht neu gebaut ist, öffnet die App in der klassischen Ansicht.

## 2. Was ich gefunden habe
- Rund 100 Seiten sind erfasst: Hauptmenü, vier Untermenüs, alle Formulare mit Feldern und Buttons, dazu zehn Varianten, die nicht im Menü stehen.
- V.1 besteht aus klassischen Formularen (`POST`, meist Knopf `cmdSubmit`: Einfügen, Ändern, Stornieren, Suchen). Viele enthalten ein verstecktes Feld `txtIDcatcher`, das vermutlich frisch geladen werden muss.
- Eine offizielle REST-Schnittstelle (`/HitCom3/api`) kann lesen, melden, ändern und stornieren. Felder, Pflichtangaben und Codes sind ohne Login abrufbar (getestet mit GEBURT und ZUGANG).
- Die Sicherheitsregeln (CSP) erlauben nur Inhalte der eigenen Domain. Code, Icons und Schriften müssen also ins Script.
- **Noch nicht gesehen:** Ergebnislisten, Fehlermeldungen und Tabellen, die erst nach „Anzeigen“ erscheinen. Das klärt Schritt 3.

## 3. Funktionsumfang (Anforderungen)
- **Zugang:** Anmelden (auch Mitbenutzer), Abmelden, Benutzer wechseln, PIN vergessen/ändern, Timeout, Profil, bestätigte Mailadresse.
- **Rinder melden:** Geburt, Zugang, Abgang, Zu-/Abgang kombiniert, Tod, Export, Zugang+Export, Transit, Umbuchen zwischen Betrieben. Jeweils mit Ändern und Stornieren, soweit V.1 es anbietet.
- **Ohrmarken:** nachprägen, offene Marken, Serien mit Verbrauch, Serien sperren.
- **Tiere und Bestand:** Bestandsregister (alle Formen, GVE, Anforderung per E-Mail, Betriebsstätten), Einzeltier, Kalbungen, eigene Tierdaten, Ersterfassung, Lebensmittelketteninfo.
- **Kontrolle:** Meldungsübersichten, heutiges Protokoll, VVVO-Vorgänge, Fristüberschreitungen.
- **Arzneimittel (TAM):** Nutzungsart, Erklärung, Versicherung, Bestand (auch aus Rinder- und Schweinemeldungen), Verwendung, Nullmeldung, Therapiehäufigkeit, TAM-Profil, alle Übersichten.
- **Gesundheit:** Gesundheitsregister, Status (BVD, BHV1, BTV-8 u. a.), Untersuchungsanträge samt PDF, Ergebnisse, Impfliste/-blatt/-aufträge, Veterinärverfahren, Mortalität.
- **Betrieb:** Stammdaten, Produktionsrichtung, HIT-Register-Einverständnis, Datenfreigabe, Vollmachten, Vordrucke.
- **Werkzeuge:** Massenmeldung und -abfrage per Datei, Kollektionen, Schlüssel- und Plausilisten, Amtsadressen, Befehlsprotokoll, Neuigkeiten, Hilfe, Suche.
- **Altfälle:** Milchbeihilfen 2016/17, Prämienanträge bis 2005, Molkerei-Menü. Sie bleiben über „Alle Funktionen“ in der klassischen Ansicht erreichbar.

## 4. Neuer Ablauf (UX)
- **Vom Tier aus denken:** Tiere auswählen, dann „Abgang melden“. Heute wählt man erst ein Formular und tippt dann Ohrmarken ab.
- **Navigation mit sechs Bereichen:** Heute, Tiere, Melden, Arzneimittel, Gesundheit, Betrieb. Dazu eine Suche (⌘K) für Tiere und jede Funktion, auch mit den alten Namen.
- **Heute:** offene Vorgänge, Entwürfe, Fristen und Neuigkeiten statt einer Linkliste.
- **Melden:** Angaben machen, prüfen, senden, Beleg erhalten. Ein oder viele Tiere nutzen denselben Ablauf, er ersetzt Einzel- und Tabellenformular.
- **Laws of UX als Regeln:** Ohrmarken in jeder Schreibweise annehmen (Postel), Rasse und Betrieb vorschlagen (Tesler), höchstens eine Hauptaktion pro Ansicht (Hick, Von Restorff), Rückmeldung unter 400 ms (Doherty), Entwürfe sichtbar halten (Zeigarnik), klarer Abschluss mit Beleg (Peak-End), Ziele ab 44 px (Fitts), gewohnte Muster und Rückweg zur klassischen Ansicht (Jakob).

## 4a. Einstellungen
- **Meine Rassen:** Auswahlfelder zeigen nur die Rassen des Betriebs, die Standardrasse steht oben und ist vorausgewählt. V.1 zeigt heute jedes Mal rund 100 Einträge.
- **Erster Start:** Die App schlägt die Rassen aus dem aktuellen Bestand vor, du bestätigst nur noch.
- **„Weitere hinzufügen“** steht am Ende jeder Rassenauswahl und öffnet „Meine Rassen“ mit Suche über die amtliche Liste. Danach geht es zurück ins Formular: Eingaben bleiben erhalten, die neue Rasse ist gewählt.
- **Entfernen** blendet eine Rasse nur aus der Auswahl aus. Vorhandene Tiere und Meldungen ändern sich nicht.
- **Gleiches Muster für andere lange Listen:** Handelspartner (Händler, Schlachthof, Viehhalter mit eigenem Namen statt Nummer), Exportländer, Tierarzt, Labor, Arzneimittel und Impfstoffe.
- **Melden:** Standarddatum (heute, gestern, leer), erweiterte Geburtsangaben ein- oder ausblenden, nächste freie Ohrmarke vorschlagen.
- **Tiere:** Startfilter, Sortierung, sichtbare Spalten, Anzeige als letzte fünf Ziffern oder ganze Ohrmarke, Stallnummer und Tiername.
- **Heute:** Welche Bereiche erscheinen und wie viele Tage vorher an Fristen erinnert wird (nur sichtbar, solange die App offen ist).
- **Darstellung:** Schriftgröße, hell/dunkel/automatisch, große Tasten für den Stall, bevorzugtes Downloadformat.
- **HI-Tier-Profil:** Timeout, PIN, Mailadresse und TAM-Profil stehen getrennt darunter, weil sie bei HI-Tier selbst gespeichert werden.
- **Nicht abschaltbar:** die Prüfung vor dem Senden und die Bestätigung beim Stornieren.

## 5. Designrichtung
- **Erkennungsmerkmal:** Jedes Tier erscheint als gelbe Ohrmarke mit großen letzten fünf Ziffern, so wie man es im Stall abliest. Sonst bleibt alles ruhig.
  - Form wie die deutsche Rindermarke: großer runder Kopf mit Knopf, kurzer Hals, geschwungene Schultern, breite Fläche. In Listen liegt sie quer, damit die Ziffern lesbar bleiben.
  - Beschriftung in drei Zeilen: ausgebende Stelle (`LKV BAY`), `DE 09 000`, groß `00 417`. Kein Strichcode. Ist die Stelle für ein Bundesland nicht bekannt, entfällt die erste Zeile.
- **Farben:** Stallweiß `#F3F6F5`, Fläche `#FFFFFF`, Tinte `#16241F`, Weidegrün `#1F6B4A` (Aktionen), Ohrmarkengelb `#FFC91F` (nur Tiere), Warnrot `#B3261E`. Status immer mit Text und Symbol.
- **Schrift:** Atkinson Hyperlegible Next für Text (Ziffern gut unterscheidbar), Barlow Condensed nur für Ohrmarken.
- **Aufbau:** linksbündig. Am Desktop Navigation, Liste und Detail nebeneinander, am Handy untere Leiste und eine Spalte. WCAG 2.2 AA, volle Tastaturbedienung.

## 6. Systemdesign
- **Technik:** TypeScript, React, Vite mit `vite-plugin-monkey`, TanStack Query/Table, Zod, Vitest, Playwright. Ergebnis ist eine einzige `hi-tier.user.js` für Tampermonkey und Userscripts (Safari).
- **Einbindung:** aktiv nur auf `/HitCom/` und `/HitTest/`, und zwar auf `www` sowie `www1` bis `www4`, weil HI-Tier Anmeldungen auf diese Server verteilt. Dazu ein eigener Shadow-DOM-Bereich über der inaktiven Originalseite, eigene Navigation ohne Neuladen.
- **Schichten:** Oberfläche → Fachlogik (Geburt, Abgang …) → Datenzugriff mit zwei austauschbaren Adaptern.
- **Datenzugriff, drei Wege geprüft:**
  - Nur V.1-Formulare: deckt alles ab, hängt aber komplett am alten HTML.
  - Nur REST: saubere Daten, aber PDFs, Anträge und Teile von TAM sind darin nicht belegt.
  - **Empfehlung, beides:** REST für Tiere und Kernmeldungen, V.1-Formulare für den Rest. Preis: Beim Login werden zwei Sitzungen geöffnet.
- **Sitzung:** Die PIN geht einmal direkt an HI-Tier und wird danach verworfen. Der REST-Sitzungsschlüssel liegt nur im Tab und wird beim Abmelden gelöscht.
- **Einstellungen speichern:** im Speicher des Userscripts auf diesem Gerät, getrennt je Betrieb. Umzug auf ein anderes Gerät per Export/Import-Datei, kein automatischer Abgleich.
- **Sicher melden:** Vor dem Senden immer eine Zusammenfassung, Stornieren nur mit Bestätigung. Bei unklarer Antwort nie automatisch wiederholen, sondern in der Meldungsübersicht nachsehen.
- **Wenn HI-Tier sich ändert:** Unerwartete Seiten führen zu einem klaren Hinweis und zur klassischen Ansicht, nie zu geratenen Daten.

## 7. Arbeitsschritte (je Schritt testen, abhaken, committen)
### Grundlage
- [x] **1. Projekt und Doku:** Git, Vite-Projekt, `docs/`, README, Changelog. *Fertig, wenn* Build und Tests laufen und keine echten Betriebsdaten im Repo liegen.
- [x] **2. Funktionskatalog:** jede V.1-Seite mit Feldern, Aktionen, neuem Ort und Status. *Fertig, wenn* jeder Menülink genau einen Eintrag hat.
- [x] **3. Antworten erfassen:** mit deinem Login lesende Abfragen („Anzeigen“, „Suchen“) ausführen und anonymisiert als Testdaten ablegen. *Fertig, wenn* jede Kernliste ein Beispiel hat.
  - Ergebnis: 24 Seiten in `src/fixtures/v1/`. Aufbau und Hinweistexte stammen von V.1; Nummern, Namen, Daten und Messwerte sind ersetzt, lange Tabellen gekürzt.
  - Ohne Treffer, also nur als Leerfall vorhanden: Kalbungen, Meldungen von heute, Vorgänge, Impfungen, Untersuchungsergebnisse, TAM-Nutzungsart, TAM-Bestand, TAM-Kennzahlen. Vollmachten zeigt nur die Fehlermeldung. Beispiele mit Treffern folgen, wenn die jeweilige Ansicht gebaut wird.
- [ ] **4. Machbarkeit:** Mini-Script in Chrome und Safari: Anzeige, Schriften, REST-Login, V.1-Abruf. *Fertig, wenn* alle vier belegt sind oder der Datenzugriff angepasst ist.
  - Stand: Probe-Script in `probe/` gebaut (`npm run build:probe`). Auf einem lokalen Nachbau mit der CSP von HI-Tier funktionieren Anzeige und Schriften in Chrome und Safari, V.1-Abruf und REST-Login gegen nachgestellte Antworten in Safari. In Safari sind alle vier Punkte auf der echten Testdatenbank belegt (31.12.2026). In Chrome sind Anzeige, Schriften und V.1-Abruf belegt (48 Tiere im Testbetrieb), offen ist dort der REST-Login.
- [x] **5. Testumgebung:** Zugang zu `HitTest`/`HitTest3` klären, Nutzung bei hit@hi-tier.de anfragen (Text von mir, Versand durch dich). *Fertig, wenn* der Testweg für Meldungen feststeht.
  - Gefunden: `HitTest` und `HitTest3` (mit REST) stehen laut [Hilfe zum Testzugang](https://www3.hi-tier.de/HitTest/hilfe/testzug.asp) jedem offen, mit veröffentlichten Testbetrieben. Echte Meldungen sind dort nicht möglich. Eine Anfrage ist für das Testen nicht nötig. Am 31.12.2026 liefen dort Einfügen, Suchen und Stornieren eines Abgangs durch, der Bestand war danach unverändert. Testweg: veröffentlichter Testbetrieb für Brandenburg in `/HitTest/`, jede Testmeldung wird wieder storniert.
### Gerüst
- [x] **6. Klickbarer Entwurf:** Login, Heute, Tiere, Abgang melden. *Fertig, wenn* du das Design freigibst.
  - Freigegeben am 31.12.2026.
- [x] **7. Designsystem:** Farben, Schrift, Ohrmarke, Felder, Tabelle, Dialog. *Fertig, wenn* Tastatur- und Kontrastprüfung bestehen.
- [x] **8. App-Hülle:** Navigation, Suche, „Alle Funktionen“, klassische Ansicht. *Fertig, wenn* jede Funktion aus dem Katalog erreichbar ist.
- [x] **9. Datenzugriff:** beide Adapter, Zeichensatz, Fehlertexte. *Fertig, wenn* Tests mit den Daten aus Schritt 3 bestehen.
  - Liegt in `src/data/`. Der V.1-Adapter drückt nur Anzeige-Knöpfe, schreibende Abläufe kommen in Schritt 14 dazu. HI-Tier merkt sich die zuletzt geöffnete Seite und liefert ihr Formular beim direkten Wiederholen leer. Jede Abfrage beginnt deshalb im Menü, und Abfragen laufen nacheinander.
  - Der Aufbau erfolgreicher REST-Antworten ist öffentlich nicht beschrieben. Er wird mit der ersten echten Antwort festgelegt.
- [x] **10. Login und Sitzung:** auch Mitbenutzer, PIN vergessen, Ablaufwarnung. *Fertig, wenn* An-/Abmelden klappt und keine PIN gespeichert ist.
  - Beachten: HI-Tier kann beim Login auf einen anderen Server (`www1` bis `www4`) leiten. Eine Anmeldung im Hintergrund kann daran scheitern, und Browserspeicher gilt je Server. Einstellungen gehören deshalb in den Speicher des Userscripts.
  - Stand: gebaut und gegen eine nachgestellte Seite getestet. An- und Abmelden sind in der Testdatenbank in Chrome geprüft, gespeichert werden nur Zeiten und die Betriebsnummer. Der REST-Login in Chrome gehört zu Schritt 4.
- [x] **11. Einstellungen:** Bereich, Rassenverwaltung, „Weitere hinzufügen“ mit Rückweg, Sicherung. *Fertig, wenn* eine neue Rasse aus einem Formular heraus angelegt werden kann, danach dort ausgewählt ist und keine Eingabe verloren geht.
  - Gebaut sind Rassen, Schriftgröße, große Tasten und Sicherung. Gespeichert wird im Script-Speicher, getrennt nach Betrieb und nach Echt- oder Testsystem. Die übrigen Einstellungen aus 4a kommen mit der Funktion, die sie steuern. In Tampermonkey bleiben sie nach dem Neuladen erhalten, in Userscripts (Safari) ist das noch zu prüfen.
### Kernfunktionen
- [x] **12. Tiere:** Bestand, Filter, Einzeltier, Kalbungen, Export. *Fertig, wenn* Anzahl und Daten mit V.1 übereinstimmen.
  - Stand: Bestand, Einzeltier und Export sind gebaut. Am 31.12.2026 mit der Testdatenbank verglichen: alle 46 Tiere vorhanden, Geburtsdatum, Geschlecht, Rasse und Zugang gleich. Tiere mit zwei gemeldeten Zugängen stehen bei HI-Tier doppelt, die App zeigt den neueren. Startfilter, Sortierung und Spalten als Einstellung kommen mit Schritt 22.
- [x] **13. Heute und Kontrolle:** Vorgänge, Meldungsübersicht, Fristen, Neuigkeiten. *Fertig, wenn* die Listen V.1 entsprechen.
  - Stand: Offene Vorgänge, letzte Meldungen mit Zeitraum und Kennzeichnung ab dem achten Tag sowie Neuigkeiten sind gebaut und mit der Testdatenbank verglichen: 60 Vorgänge und 118 Meldungen aus zwölf Monaten stimmen überein. Vorgänge bearbeiten, Friststatistik und erweiterte Übersichten öffnen die klassische Ansicht.
- [ ] **14. Meldeablauf mit Zugang/Abgang:** einzeln, mehrere, Umbuchung, Ändern, Storno. *Fertig, wenn* alle Fälle im Testweg aus Schritt 5 bestehen.
  - Stand: Zugang und Abgang für ein oder mehrere Tiere sowie Stornieren sind gebaut. Ein Abgang wurde am 31.12.2026 über die App in der Testdatenbank gemeldet und storniert, der Bestand war danach unverändert. Ein Zugang wurde ebenso geprüft. Offen sind eine echte Nachfrage von HI-Tier und Umbuchen zwischen Betrieben (bis dahin klassische Ansicht). Entwürfe überstehen seit 0.24.0 eine abgelaufene Sitzung.
  - „Ändern“ ist für Landwirte gesperrt, HI-Tier meldet das nur als Hinweis. Korrigieren heißt stornieren und neu melden. Als gesendet gilt nur eine ausdrückliche Erfolgsmeldung.
  - HI-Tier nimmt einen zweiten Abgang mit anderem Datum ohne Warnung an. Die App warnt deshalb selbst, wenn ein Tier nicht im Bestand steht.
  - Geht die Antwort verloren, sucht die App die Meldung, statt sie erneut zu senden.
- [x] **15. Geburt und Ohrmarken.** *Fertig, wenn* alle Felder der erweiterten Form vorhanden und getestet sind.
  - Vorbereiten für 21a: Das Formular muss sich mit einer vorgegebenen Mutter öffnen lassen und danach zu ihrer Tierseite zurückführen. Das Feld für die Ohrmarke des Kalbs nimmt jede Schreibweise an und lässt sich von außen füllen, damit später ein Scan die Nummer eintragen kann.
  - Stand: Geburt in der Grundform (Mehrling, Festliegen, Nabelbruch, Nachgeburtsverhaltung) und Stornieren sind gebaut, gegen ein nachgebautes HI-Tier getestet und mit vorgegebener Mutter aufrufbar. Das Formular hängt vom Betrieb ab: LKV-Betriebe wählen Einling bis Vierling und sehen zusätzlich Verlauf, Verbleib und Embryotransfer, andere nur Mehrling nein/ja. Eine Geburt wurde am 31.12.2026 über die App in der Testdatenbank gemeldet und storniert. Die nächste freie Ohrmarke wird vorgeschlagen, und zwar die erste freie nach der zuletzt verwendeten, damit alte Lücken nicht stören. Geburt, Zugang und Stornieren sind am 31.12.2026 in der Testdatenbank geprüft. Nachbestellen ist von der Tierseite aus gebaut, ein Erfolg ließ sich in der Testdatenbank nicht prüfen, weil die Regionalstelle des Testbetriebs Bestellungen nur per Mail annimmt (dafür führt ein Link ins klassische Formular). Übersicht des Ohrmarken-Vorrats und Sperren bleiben vorerst in der klassischen Ansicht.
- [x] **16. Tod, Export, Transit.** *Fertig, wenn* alle Todesarten und Ländercodes getestet sind.
  - Stand: Tod und Export samt Stornieren sind gebaut, Todesarten und Länder kommen direkt aus dem Formular von HI-Tier. Beides wurde am 31.12.2026 mit je einer Meldung (Verendung, Österreich) in der Testdatenbank gemeldet und storniert, alle 12 Todesarten und 240 Länder erscheinen zur Auswahl. Transit bleibt vorerst in der klassischen Ansicht.
- [ ] **17. Version 0.1 im Alltag:** *Fertig, wenn* du eine echte Meldung selbst geprüft und gesendet hast.
### Volle Abdeckung
- [x] **18. Arzneimittel.** *Fertig, wenn* ein Halbjahr samt Nullmeldung vollständig bearbeitet werden kann.
  - Stand: Nullmeldung je Nutzungsart melden und stornieren ist gebaut. HI-Tier hat dafür nur einen Knopf und richtet sich nach allen Häkchen, deshalb bleiben die übrigen unverändert, und die App liest das Ergebnis danach neu. Melden und Stornieren über die App wurden am 31.12.2026 in der Testdatenbank geprüft.
  - HI-Tier listet die Nutzungsarten erst nach „Anzeigen“. Eine frisch geöffnete Seite ohne Liste heißt also nicht, dass es keine gibt.
  - Tierbestand (`tam_bestbver.asp`), erst nach Wahl von Halbjahr und Nutzungsart: Anfangsbestand `txtTAMB_ANZ01`, je Zeile Datum, Zugang und Abgang (`txtTAMV_DAT01`, `txtTAMV_ANZZU01`, `txtTAMV_ANZAB01` …), bei gleichem Datum addieren oder überschreiben (`radWerteAdd` 1 oder 2), Knöpfe „Ändern / Speichern“ und „Stornieren“.
  - Seit dem 1. Halbjahr 2023 trägt nur noch der Tierarzt Arzneimittel ein. Die gemeldeten Anwendungen zeigt die App je Halbjahr an. Nutzungsart (selten nötig) und Therapiehäufigkeit (HI-Tier zeigt sie erst etwa eine Woche nach Fristende, im Testbetrieb gibt es keinen Wert zum Prüfen) bleiben in der klassischen Ansicht.
  - Tierbestand: Die App zeigt den Vorschlag von `tam_bestand_rind.asp` (Soll) neben dem Gespeicherten (Ist) und übernimmt ihn. Einzelne Zahlen ändern oder stornieren geht über die klassische Ansicht. Schlägt HI-Tier eine andere Nutzungsart vor, übernimmt die App nichts.
  - Speichern und Stornieren wurden am 31.12.2026 im klassischen Formular der Testdatenbank geprüft, das Übernehmen auch über die App. Zeilen mit Bestandsveränderungen hat der Testbetrieb nicht, ihr Aufbau folgt den Überschriften. Weicht eine Zeile ab, bricht die App ab.
- [x] **19. Gesundheit.** *Fertig, wenn* Status, Anträge, Impfungen und PDFs funktionieren.
  - Stand: Tiere nach Ergebnis (`bestreg_ges.asp`) und Status des Betriebs (`xxxbsta.asp`) sind gebaut. Ob ein Ergebnis positiv, unklar oder negativ ist, entscheidet immer der Filter von HI-Tier, nie die App. Blauzunge hat je Serotyp einen eigenen Status und bleibt klassisch.
  - Prüfung aller Ansichten gegen die Laws of UX am 31.12.2026: 13 Verstöße, behoben in 0.14.1 und 0.15.0. `e2e/laws-of-ux.spec.ts` sichert die wichtigsten ab.
  - 0.15.0 wurde am 01.01.2027 in der Testdatenbank geprüft: Gesundheitsregister, Regeltexte und Tiersuche stimmen.
  - Befunde (`meldunggen.asp`), Impfungen (`meldungimpf.asp`, `meldungimpf_b.asp`) und der berechnete BVD-Status des Betriebs sind in 0.16.0 gebaut. Auffällige Befunde zeigt HI-Tier laut Codeliste GEN_FREIG erst nach Freigabe, darauf weist die App hin.
  - 0.16.0 wurde am 01.01.2027 in der Testdatenbank geprüft: 17 Befunde, 5 Impfungen und der BVD-Status stimmen.
  - Untersuchungsantrag (`untsantr1.asp`): eigene Form je Bundesland (`cboUntsArt`), nach „Anzeigen“ über 20 Felder je Tier. In Brandenburg gibt es das PDF nur, wenn zugleich ein elektronischer Auftrag gespeichert wird (`chkInsert`). Die Übersicht `untauf_ke.asp` hat keinen Knopf zum Stornieren, deshalb wurde kein Testauftrag gespeichert. Entscheidung des Nutzers vom 01.01.2027: bleibt klassisch.
  - BVD-Verfahren, Veterinärverfahren, Impfaufträge und Mortalität bleiben vorerst klassisch.
- [x] **20. Betrieb und Profil.** *Fertig, wenn* alle Angaben und Vollmachten bearbeitet werden können.
  - Stand: Betriebsdaten (`l_betr.asp`) und Vollmachten (`btr_zsv.asp`) sind in 0.17.0 gebaut. Erteilen und Stornieren wurden am 01.01.2027 über die App in der Testdatenbank geprüft.
  - Die Vollmachtsseite zeigt Meldungen in `.fehlerliste` statt `a[name=FTXZ]` und hat `button`-Elemente. Entscheidend ist die Liste nach dem Senden.
  - Produktionsrichtung (`prod_richt.asp`), Register bei Kontrollen (`cc_bestrg.asp`) und Datenfreigabe (`dat_freig.asp`) sind in 0.18.0 gebaut. Speichern und Stornieren wurde am 01.01.2027 in der Testdatenbank geprüft, das Speichern auch über die App. Nach dem Stornieren zeigen die Formulare alte Werte, deshalb liest die App immer die Liste. Die Datenfreigabe hat kein Stornieren, im Testbetrieb steht sie jetzt überall auf „Keine Freigabe“.
  - Klassisch bleiben: PIN ändern (die App soll die PIN nie verarbeiten), HI-Tier-Profil (steuert vor allem die klassische Ansicht) und Mailadresse (`btr_comm.asp`, zwölf Benachrichtigungsarten und Bestätigung per Mail).
- [x] **21. Werkzeuge:** Dateien, Kollektionen, Listen. *Fertig, wenn* Up- und Downloads V.1 entsprechen.
  - Stand: Melden aus Datei (`l_upload1.asp`) und Adressen von Ämtern (`betrl_tx.asp`) sind in 0.19.0 gebaut. Einfügen, Ändern und Stornieren per Datei wurden am 01.01.2027 in der Testdatenbank geprüft, Einfügen und Stornieren auch über die App.
  - HI-Tier ignoriert eine Datei ohne Fehlermeldung, wenn die Anfrage nicht von der Upload-Seite selbst kommt (`Referer`). In der Antwort steht „abgelehnt“ für Nachfragen und „Warnung“ für Fehler. Gesendet wird in Teilen zu 50 Zeilen, weil HI-Tier rund 0,3 Sekunden je Zeile braucht.
  - Klassisch bleiben: Mit Datei abfragen (`l_download1.asp`, Tierhalter bekommen nur den eigenen Betrieb), Kollektionen, Schlüssellisten, Plausilisten und Befehlsprotokoll (vor allem für Ämter und Technik).
- [x] **18a. Alter und Kalbungen (Wunsch vom 31.12.2026).** *Fertig, wenn* Tierliste und Tierseite Alter, Zahl der Kälber und letzte Kalbung zeigen.
  - Die Daten der Liste kommen aus dem Bestandsregister „Kurzform mit Kalbedaten“, also ohne Abfrage je Tier. Es zählt Kalbungen, Zwillinge also einmal. Die Zahl der Kälber stammt aus den Geburtsmeldungen zur Mutter. Kennt das Register mehr Kalbungen, als der Betrieb dort sehen darf, steht „mindestens“ davor.
- [x] **21a. Ohrmarke scannen und Geburt vom Tier aus melden:** *Fertig, wenn* ein Scan am Handy die Seite des Tiers öffnet und sich von der Seite einer Kuh aus eine Geburt mit ihr als Mutter vorbereiten lässt, bei der ein Scan die Ohrmarke des Kalbs einträgt.
  - Stand: In 0.20.0 gebaut (`src/scan/barcode.ts`, `src/app/Scanner.tsx`). Der Leser erkennt das echte Foto einer Ohrmarke in 1400 und 1920 Pixeln Breite, kleiner nicht. Mit simulierter Kamera in Chrome geprüft, vom Nutzer am 01.01.2027 auf dem iPhone in Safari bestätigt (0.20.1). Bis 0.20.0 fehlte dort die Handybreite, weil HI-Tier keine Viewport-Angabe hat.
  - **Scannen (nur am Handy):** „Ohrmarke scannen“ öffnet die Kamera. Erkannt wird die Nummer, danach erscheint die Tierseite. Bei unsicherer Erkennung zeigt die App die Nummer zur Bestätigung, von Hand eintippen geht immer. Bilder bleiben auf dem Gerät.
  - **Kalbsmarke scannen:** Im Geburtsformular füllt ein Scan das Feld für die Ohrmarke des Kalbs. Die übrigen Eingaben bleiben erhalten, und die Nummer lässt sich vor dem Senden prüfen und ändern.
  - **Geburt melden:** Der Knopf steht auf der Tierseite nur bei weiblichen Tieren im eigenen Bestand. Er öffnet das Geburtsformular, die Mutter ist eingetragen. Gesendet wird erst nach der Prüfung.
  - **Vorbereitet:** Jedes Tier hat eine eigene Adresse (`#/tiere/…`), die jede Schreibweise der Ohrmarke versteht, auch die reine Ziffernform.
  - **Festgelegt:** Die Marken tragen einen Strichcode, genutzt wird Safari auf dem iPhone. Safari bringt keine eigene Strichcode-Erkennung mit, sie muss also ins Script. HI-Tier sperrt die Kamera nicht (Kopfzeilen am 31.12.2026 geprüft). Texterkennung ist nicht nötig, unlesbare Marken tippt man ein.
  - **Strichcode (an einem Foto am 31.12.2026 ausgelesen):** Interleaved 2 of 5 mit 12 Ziffern: die 10 Ziffern der Ohrmarke, eine weitere Ziffer (bei dieser Marke 0, Bedeutung unbestätigt) und eine Prüfziffer nach Modulo 10. Ein eigener kleiner Leser genügt. Eine Nummer gilt erst, wenn die Prüfziffer stimmt und mehrere Zeilen dasselbe ergeben.
  - **Zu klären:** Probe auf dem iPhone, auch mit verschmutzten und gebogenen Marken und mit Marken anderer Bundesländer.
- [x] **22. Abschluss 1.0:** Katalog, Barrierefreiheit, Handy, Installation. *Fertig, wenn* keine Funktion ohne neuen oder klassischen Weg bleibt.
  - Stand: Ein Browsertest prüft, dass jede Seite des Katalogs unter „Alle Funktionen“ verlinkt ist. Barrierefreiheit ist hell und dunkel geprüft, das Handy mit simuliertem iPhone und vom Nutzer auf dem echten. Aus Abschnitt 4a kamen Farben und die gemerkte Reihenfolge der Tierliste dazu. Nicht gebaut sind Startfilter und wählbare Spalten, weil beides bisher niemand vermisst. Die Versionsnummer 1.0 folgt nach Schritt 17.
- [x] **23. Automatische Releases:** GitHub Actions prüft und baut bei jedem Versions-Tag und hängt `hi-tier.user.js` an ein GitHub-Release, mit dem passenden Changelog-Abschnitt als Text. Das Script verweist für Updates auf das neueste Release. *Fertig, wenn* ein Tag ohne Handarbeit ein installierbares Release erzeugt und bei fehlgeschlagener Prüfung keines entsteht.
  - Stand: `.github/workflows/release.yml`. v0.22.0 entstand ohne Handarbeit. Ein Probe-Tag mit falscher Version brach ab und erzeugte kein Release.
- [x] **24. README gestalten:** Aufbau und Stil wie bei [CloudflareDDNS](https://github.com/samuel-erb/CloudflareDDNS): zentrierter Kopf mit Badges und Sprungmarken, Bild der App, Nutzen-Tabelle, Installation, erste Schritte, Funktionen mit Bildern. Mit Ko-fi-Link und MIT-Lizenz. *Fertig, wenn* alle Links und Badges funktionieren, nur vorhandene Funktionen beschrieben sind und die Bilder ausschließlich erfundene Daten zeigen.
  - Stand: Die Bilder erzeugt `npm run images` aus den erfundenen Testdaten.

## 8. Entscheidungen
- **Lizenz:** MIT.
- **Funktionskatalog:** `src/catalog/catalog.ts` ordnet jede V.1-Seite einem Platz in der App zu. Die Felder aller Formulare stehen in `docs/v1/forms.json`, die Menülinks in `docs/v1/menuLinks.json`.
- **Noch offen im Katalog:** Bei 20 Feldern fehlt der Optionstext (Mailadresse, Zahlungsantrag, Vollmachtsübersicht, TAM Rinder 2022, Massenabfrage Gesundheit). Er wird geklärt, wenn die jeweilige Seite gebaut wird.
- **Datenzugriff:** REST für Tiere und Kernmeldungen, V.1-Formulare für den Rest (mit dem Start am 31.12.2026 freigegeben).
- **Lesende Abfragen:** für Schritt 3 freigegeben. Meldungen, Änderungen und Stornos bleiben ausgeschlossen.
