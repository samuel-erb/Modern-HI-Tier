# Barrierefreiheit

Modern-HI-Tier soll für alle nutzbar sein, egal mit welchen Fähigkeiten oder Hilfsmitteln. Hier steht, was heute geht, was noch
nicht geht und wie du eine Barriere meldest. Unser Ziel sind die Regeln der WCAG 2.2, Stufe AA. Das ist ein Ziel, keine
bestätigte Konformität.

## Was heute geht

- **Tastatur:** Die App ist für die Bedienung ohne Maus gebaut. Der Fokus ist sichtbar, und mit `Strg` + `K` oder `⌘` + `K`
  öffnet sich die Suche.
- **Kontrast:** Die Textfarben erreichen hell und dunkel mindestens 4,5 zu 1. Die App richtet sich nach dem Gerät oder nach deiner
  Wahl unter „Einstellungen“.
- **Größe:** Es gibt drei Schriftgrößen und größere Tasten für den Stall. Die Schrift Atkinson Hyperlegible Next macht ähnliche
  Zeichen gut unterscheidbar.
- **Farbe:** Hinweise und Fehler stehen immer auch als Text da.
- **Bewegung:** Ist am Gerät „Bewegung reduzieren“ eingestellt, verzichtet die App auf Animationen.
- **Scannen ist freiwillig:** Jede Ohrmarke lässt sich auch von Hand eingeben.

Automatische Prüfungen mit axe laufen vor jedem Release über die wichtigsten Ansichten.

## Bekannte Grenzen

- Mit einem Screenreader wurde die App noch nicht von Hand geprüft. Automatische Prüfungen finden nur einen Teil der Barrieren.
- Die klassische Ansicht und PDF-Dateien stammen von HI-Tier. Darauf haben wir keinen Einfluss.
- Die Oberfläche gibt es nur auf Deutsch.

## Unterstützte Umgebungen

Chrome und Safari am Mac sowie Safari am iPhone, wie unter [Installation](README.md#installation) beschrieben.

## Eine Barriere melden

[Melde die Barriere auf GitHub](https://github.com/samuel-erb/Modern-HI-Tier/issues/new?template=accessibility.yml) oder schreib an
contact@samuel-erb.de, wenn es nicht öffentlich sein soll. Hilfreich ist, was du tun wolltest, was im Weg war und welchen Browser
und welche Hilfsmittel du nutzt. Eine Behinderung musst du nie erklären. Bitte keine echten Ohrmarken, Betriebsnummern, Namen
oder Adressen angeben.

Barrieren, die jemanden ganz von der Nutzung abhalten, kommen zuerst. Dauert eine Lösung länger, suchen wir einen Umweg und
beschreiben ihn in der Meldung.

## Für Mitwirkende

- Alles muss mit der Tastatur gehen, Ziele sind mindestens 44 Pixel groß.
- Farbe ist nie das einzige Zeichen.
- Neue Ansichten bekommen eine Prüfung mit axe und kommen in `e2e/phone.spec.ts`.
- Bilder in der Dokumentation brauchen einen Text, der sagt, was sie zeigen.

Verantwortlich für diese Seite und für gemeldete Barrieren ist der Maintainer des Projekts.
