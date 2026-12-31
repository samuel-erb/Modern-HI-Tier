export type Bereich =
  | 'Heute'
  | 'Tiere'
  | 'Melden'
  | 'Arzneimittel'
  | 'Gesundheit'
  | 'Betrieb'
  | 'Einstellungen'
  | 'Hilfe';

/** klassisch: öffnet die V.1-Seite. neu: in der App gebaut. */
export type Status = 'klassisch' | 'neu';

export interface Funktion {
  id: string;
  /** Name in der neuen App */
  titel: string;
  bereich: Bereich;
  /** V.1-Seiten oder Links, die diese Funktion ersetzt. Die erste ist der Einstieg in der klassischen Ansicht. */
  seiten: string[];
  /** Frühere Namen und andere Wörter, unter denen die Suche die Funktion findet */
  begriffe: string[];
  status: Status;
  /** Schritt in docs/PLAN.md. Fehlt er, bleibt die Funktion dauerhaft in der klassischen Ansicht. */
  schritt?: number;
}

type Zeile = [id: string, titel: string, seiten: string[], begriffe?: string[], status?: Status];

const gruppe = (bereich: Bereich, schritt: number | undefined, zeilen: Zeile[]): Funktion[] =>
  zeilen.map(([id, titel, seiten, begriffe = [], status = 'klassisch']) => ({
    id,
    titel,
    bereich,
    seiten,
    begriffe,
    status,
    ...(schritt === undefined ? {} : { schritt }),
  }));

export const katalog: Funktion[] = [
  // Heute und Kontrolle
  ...gruppe('Heute', 13, [
    ['vorgaenge', 'Offene Vorgänge', ['vorglist.asp', 'vorglistx.asp'], ['VVVO-Vorgangsliste', 'fehlerhafte Meldungen', 'zu prüfen']],
    ['meldungen', 'Meldungen', ['meldung.asp', 'meldungx.asp'], ['Meldungsübersicht', 'erweitert']],
    ['meldungen-heute', 'Heute gemeldet', ['meldungh.asp'], ['Meldeprotokoll von heute']],
    ['meldefristen', 'Überschrittene Meldefristen', ['meldung3n.asp'], ['Meldefristüberschreitung', 'Statistik']],
    ['neuigkeiten', 'Neuigkeiten', ['neuigkeiten.asp'], ['Ankündigungen', 'aktuelle Mitteilungen']],
  ]),

  // Tiere
  ...gruppe('Tiere', 12, [
    ['bestand', 'Bestand', ['bestreg.asp', 'bestregb.asp', 'bestrega.asp'], ['Bestandsregister', 'Anforderung', 'Betriebsstätten', 'GVE']],
    ['einzeltier', 'Tier ansehen', ['einztier.asp'], ['Einzeltierverfolgung', 'Lebenslauf']],
    ['kalbungen', 'Kalbungen', ['l_kalbun.asp'], ['Kalbungen zu einem Tier', 'Mutter']],
    ['tierdaten', 'Eigene Tierdaten', ['rinddatareg.asp', 'rinddatal.asp', 'meldungrinddata.asp'], ['Tiername', 'Stallnummer', 'Nutzungsart', 'RINDDATA']],
    ['ersterfassung', 'Ersterfassung', ['ersterf.asp'], ['Ersterfassungsdaten']],
    ['lebensmittelkette', 'Lebensmittelketteninfo', ['bestreg_lmki.asp'], ['Tierauswahl für Lebensmittelketteninformation', 'Schlachtung', 'LMKI']],
  ]),
  ...gruppe('Tiere', 21, [
    ['tierlisten', 'Gemerkte Listen', ['coll_fill.asp', 'coll_out.asp'], ['Kollektionen', 'befüllen und bearbeiten', 'ausgeben']],
  ]),

  // Melden
  ...gruppe('Melden', 14, [
    ['bewegung', 'Zugang und Abgang', ['l_beweg.asp', 'l_zuab.asp', 'bestreg_abzu.asp', 'l_uploadabzu.asp'], ['Tierbewegungen', 'Zugang', 'Abgang', 'Zu/Abgang kombiniert', 'Umbuchen', 'Verkauf', 'Zukauf']],
  ]),
  ...gruppe('Melden', 15, [
    ['geburt', 'Geburt', ['l_gebu.asp', 'l_gebut.asp', 'geburtsmeld.asp', 'bestreg_geb.asp'], ['Geburtsmeldung', 'Kalbung', 'Kalb']],
    ['ohrmarke-ersetzen', 'Ohrmarke nachbestellen', ['l_nachb.asp', 'l_nachbt.asp'], ['Ohrmarke nachprägen', 'Nachprägung', 'verloren']],
    ['ohrmarken', 'Ohrmarken-Vorrat', ['lomseriev.asp', 'lomserie.asp'], ['offene Ohrmarken', 'zugeteilte Ohrmarken-Serien', 'Verbrauch']],
    ['ohrmarken-sperren', 'Ohrmarken sperren', ['lomsneg.asp'], ['Sperrung von Ohrmarken-Serien']],
  ]),
  ...gruppe('Melden', 16, [
    ['tod', 'Tod oder Verlust', ['l_tod.asp'], ['Verendung', 'Hausschlachtung', 'Diebstahl', 'Tötung']],
    ['export', 'Export', ['l_export.asp', 'l_expo.asp', 'l_zuexpo.asp'], ['Versendung', 'Ausfuhr', 'Zugang und Export/Versendung kombiniert']],
    ['transit', 'Transit', ['l_transit.asp', 'l_transitt.asp', 'meldungt.asp'], ['Einfuhr mit sofortiger Wiederausfuhr', 'Import', 'Meldungsübersicht für Transittiere']],
  ]),
  ...gruppe('Melden', 21, [
    ['datei-melden', 'Aus Datei melden', ['l_upload1.asp'], ['Massenmeldungen per Datei', 'CSV', 'Upload']],
    ['datei-abfragen', 'Mit Datei abfragen', ['l_download1.asp'], ['Massenabfragen per Datei', 'CSV', 'Download']],
  ]),

  // Arzneimittel (TAM)
  ...gruppe('Arzneimittel', 18, [
    ['tam-verwendung', 'Antibiotika-Verwendung', ['tam_xabawt.2022.asp', 'tam_meldungxabaw.asp'], ['Verwendung antibakteriell wirksamer Substanzen', 'Behandlung', 'TAM']],
    ['tam-nullmeldung', 'Nullmeldung', ['tam_xabawt0m.asp'], ['Fehlanzeige', 'keine Antibiotika']],
    ['tam-bestand', 'Tierbestand und Veränderungen', ['tam_bestbver.asp', 'tam_bestand_rind.asp', 'tam_bestand_rind.2022.asp', 'tam_bestand_schwein.asp', 'tam_meldungbebv.asp'], ['Bestandsveränderungen', 'aus VVVO-Meldungen']],
    ['tam-nutzungsart', 'Nutzungsart', ['tam_halt.asp', 'tam_meldunghalt.asp'], ['TAM-Nutzungsart', 'Mast']],
    ['tam-erklaerung', 'Erklärung zu Dritten', ['tam_erkl.asp', 'tam_meldungerkl.asp'], ['Tierhalter-Erklärung', 'Tierarzt meldet']],
    ['tam-versicherung', 'Versicherung gegenüber der Behörde', ['tam_have.asp', 'tam_haveh.asp', 'tam_meldunghave.asp'], ['Tierhalter-Versicherung', 'TAMG']],
    ['tam-kennzahlen', 'Therapiehäufigkeit', ['tam_stat.asp', 'tam_meldungstat.asp'], ['Kennzahlen', 'TAM-Vorgänge', 'Statistik']],
    ['tam-arzneimittel', 'Arzneimittel suchen', ['tam_meldungarzn.asp'], ['Zulassungsnummer', 'Medikament']],
    ['tam-profil', 'Benachrichtigungen zu Arzneimitteln', ['tam_prof.asp'], ['TAM-Profil']],
  ]),

  // Gesundheit
  ...gruppe('Gesundheit', 19, [
    ['gesundheit-bestand', 'Gesundheit im Bestand', ['bestreg_ges.asp', 'l_download5.asp'], ['Bestandsregister mit Gesundheitsdaten', 'Massenabfragen von Gesundheitsdaten']],
    ['betriebsstatus', 'Status des Betriebs', ['xxxbsta.asp'], ['Betriebsstatus', 'BHV1', 'Brucellose', 'Leukose', 'BVD']],
    ['bvd-abfrage', 'BVD-Status abfragen', ['l_download2.asp', 'l_download2b.asp'], ['Einzeltierstatus BVD', 'Betriebsstatus BVD']],
    ['bvd-verfahren', 'BVD-Verfahren', ['meldungbvdt.asp', 'bvdberg.asp', 'meldungbvderg.asp'], ['Beitrittserklärungen', 'einzelner Betrieb', 'Bayern']],
    ['btv8-status', 'BTV-8-Status', ['l_downloadBtv8.asp'], ['Blauzunge', 'BTV-8 Tierstatus']],
    ['untersuchungsantrag', 'Untersuchung beantragen', ['untsantr1.asp', 'l_download3n.asp', 'l_download4.asp', 'untsantr1n_mon.asp', 'untauf_ke.asp'], ['Untersuchungsanträge', 'Labor', 'Probe', 'Auktionstiere', 'Schweine', 'Schafe/Ziegen', 'Geflügel']],
    ['untersuchungsergebnisse', 'Untersuchungsergebnisse', ['meldunggen.asp'], ['Meldungsübersicht Untersuchungsergebnisse', 'Befund']],
    ['impfung-planen', 'Impfung vorbereiten', ['impfungliste.asp', 'impf_bliste.asp', 'impauf.asp'], ['Impfliste', 'Impfblatt', 'Elektronische Impfaufträge']],
    ['impfungen', 'Impfungen', ['meldungimpf.asp', 'meldungimpf_b.asp'], ['Meldungsübersicht Impfungen', 'Bestandsimpfungen']],
    ['veterinaerverfahren', 'Veterinärverfahren', ['vet_vertei.asp', 'meldungvet_vertei.asp'], ['Teilnahme', 'Verbringung']],
    ['mortalitaet', 'Rindermortalität', ['ri_mort.asp'], ['Todesfälle', 'Betriebsjahresstatistik']],
  ]),

  // Betrieb
  ...gruppe('Betrieb', 20, [
    ['betriebsdaten', 'Betriebsdaten', ['l_betr.asp', 'l_btr.asp', 'hilfe/adressdaten.asp'], ['Adresse', 'Erweiterte Übersicht', 'Typen']],
    ['produktionsrichtung', 'Produktionsrichtung', ['prod_richt.asp', 'meldungprod.asp'], ['Milchkühe', 'Mutterkühe', 'Statistik']],
    ['register-einverstaendnis', 'Einverständnis zum HIT-Register', ['cc_bestrg.asp', 'meldungcc_bestrg.asp'], ['Einverständniserklärung']],
    ['datenfreigabe', 'Datenfreigabe', ['dat_freig.asp'], ['Freiwillige Datenfreigabe', 'Freigabe von Namen und Adresse']],
    ['vollmachten', 'Vollmachten', ['btr_zsv.asp', 'meldungbtr_zsv.asp', 'betrlistvm.asp', 'bvdteilb.asp'], ['Hoftierarzt', 'Terminampel', 'Vollmachtsvordrucke und Formulare']],
  ]),
  ...gruppe('Betrieb', 21, [
    ['amtsadressen', 'Adressen von Ämtern', ['betrl_tx.asp', '../rs-adress.html'], ['Verwaltungsstellen', 'Regionalstelle', 'Veterinäramt', 'RS-Adressen']],
  ]),
  // Ältere Programme bleiben dauerhaft in der klassischen Ansicht
  ...gruppe('Betrieb', undefined, [
    ['milchverringerung', 'Milchverringerung 2016/17', ['prmmredfa.asp', 'prmmredza.asp', 'prmmred_meld.asp', '../infoMRED.html'], ['Beihilfeantrag', 'Förderantrag', 'Zahlungsantrag', 'Milchmengenreduzierungsprogramm']],
    ['milchsonderbeihilfe', 'Milchsonderbeihilfe 2017', ['prmmibe2.asp'], ['Antrag nach Milchsonderbeihilfeverordnung', 'BLE']],
    ['praemien', 'Prämienanträge bis 2005', ['prpot.asp'], ['Potentielle Prämienanträge', 'Schlachtprämie']],
    ['molkerei', 'Molkerei', ['menuemol.asp'], ['Auswahlmenü Molkerei', 'Milchprämie']],
  ]),

  // Einstellungen und Konto
  ...gruppe('Einstellungen', 10, [
    ['anmelden', 'Anmelden', ['login.asp'], ['anderer Benutzer', 'Mitbenutzer', 'Benutzer wechseln']],
    ['pin-vergessen', 'PIN vergessen', ['pinlost.asp'], ['PIN-Anforderung', 'Passwort vergessen']],
    ['abmelden', 'Abmelden', ['logoff.asp'], ['Logout']],
  ]),
  ...gruppe('Einstellungen', 20, [
    ['pin-aendern', 'PIN ändern', ['l_pin.asp'], ['Passwort ändern']],
    ['profil', 'HI-Tier-Profil', ['profile.asp'], ['Benutzer- und Programm-Profil', 'Timeout', 'Downloadformat']],
    ['mailadresse', 'Mailadresse', ['btr_comm.asp', 'download/Anleitung -  Bestätigter Kommunikationskanal - PIN.pdf'], ['Bestätigter Kommunikationskanal', 'Benachrichtigungen', 'Handbuch']],
  ]),

  // Hilfe und Nachschlagen
  ...gruppe('Hilfe', 21, [
    ['hilfe', 'Hilfe', ['hilfe/faq.asp', 'hilfe/suchen.asp', 'hilfe/l_nachb.asp', '../infoTA.html', '/infoTA.html'], ['häufig gestellte Fragen', 'FAQ', 'Volltextsuche', 'Hilfetext', 'Tierarzneimittel']],
    ['schluessellisten', 'Schlüssellisten', ['codelist.asp'], ['Codes', 'Rasseschlüssel', 'Länderschlüssel']],
    ['pruefregeln', 'Prüfregeln', ['plaulist.asp'], ['Plausilisten', 'Plausibilitätsprüfungen', 'Fehlernummer']],
    ['befehlsprotokoll', 'Technisches Protokoll', ['hitcache.asp'], ['internen Befehle', 'HitCache']],
    ['rechtliches', 'Impressum und Datenschutz', ['/zdb-adress.html', '/zdb-datenschutz.html', '/zdb-Barrierefreiheit.html'], ['Barrierefreiheit', 'Bay.StMELF', 'Stellen der Länder']],
  ]),

  // Menüseiten ersetzt die Navigation, die alten Menüs bleiben über die klassische Ansicht erreichbar
  ...gruppe('Hilfe', 8, [
    ['menues', 'Alle Funktionen', ['menue.asp', 'menuea.asp', 'menuetam.asp', 'menueges.asp'], ['Menü-Seite', 'Auswahlmenü', 'weitere Abfragen und Funktionen']],
  ]),
];
