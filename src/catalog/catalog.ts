export type Area =
  | 'Heute'
  | 'Tiere'
  | 'Melden'
  | 'Arzneimittel'
  | 'Gesundheit'
  | 'Betrieb'
  | 'Einstellungen'
  | 'Hilfe';

/** classic: opens the V.1 page. new: built in the app. */
/** "partial": the main page is rebuilt, the further pages are not */
export type Status = 'classic' | 'partial' | 'new';

export interface Feature {
  id: string;
  /** Name in the new app */
  title: string;
  area: Area;
  /** V.1 pages or links this feature replaces. The first one is the entry point in the classic view. */
  pages: string[];
  /** Legacy names and other words the search should match */
  terms: string[];
  status: Status;
  /** Step in docs/PLAN.md. If missing, the feature stays in the classic view for good. */
  step?: number;
}

type Row = [id: string, title: string, pages: string[], terms?: string[], status?: Status];

const group = (area: Area, step: number | undefined, rows: Row[]): Feature[] =>
  rows.map(([id, title, pages, terms = [], status = 'classic']) => ({
    id,
    title,
    area,
    pages,
    terms,
    status,
    ...(step === undefined ? {} : { step }),
  }));

export const catalog: Feature[] = [
  // Today and checks
  ...group('Heute', 13, [
    ['issues', 'Offene Vorgänge', ['vorglist.asp', 'vorglistx.asp'], ['VVVO-Vorgangsliste', 'fehlerhafte Meldungen', 'zu prüfen'], 'new'],
    ['reports', 'Meldungen', ['meldung.asp', 'meldungx.asp'], ['Meldungsübersicht', 'erweitert'], 'new'],
    ['reports-today', 'Heute gemeldet', ['meldungh.asp'], ['Meldeprotokoll von heute'], 'new'],
    ['deadlines', 'Überschrittene Meldefristen', ['meldung3n.asp'], ['Meldefristüberschreitung', 'Statistik']],
    ['news', 'Neuigkeiten', ['neuigkeiten.asp'], ['Ankündigungen', 'aktuelle Mitteilungen'], 'new'],
  ]),

  // Animals
  ...group('Tiere', 12, [
    ['herd', 'Bestand', ['bestreg.asp', 'bestregb.asp', 'bestrega.asp'], ['Bestandsregister', 'Anforderung', 'Betriebsstätten', 'GVE'], 'new'],
    ['animal', 'Tier ansehen', ['einztier.asp'], ['Einzeltierverfolgung', 'Lebenslauf'], 'new'],
    ['calvings', 'Kalbungen', ['l_kalbun.asp'], ['Kalbungen zu einem Tier', 'Mutter'], 'new'],
    ['animal-details', 'Eigene Tierdaten', ['rinddatareg.asp', 'rinddatal.asp', 'meldungrinddata.asp'], ['Tiername', 'Stallnummer', 'Nutzungsart', 'RINDDATA']],
    ['initial-registration', 'Ersterfassung', ['ersterf.asp'], ['Ersterfassungsdaten']],
    ['food-chain', 'Lebensmittelketteninfo', ['bestreg_lmki.asp'], ['Tierauswahl für Lebensmittelketteninformation', 'Schlachtung', 'LMKI']],
  ]),
  ...group('Tiere', 21, [
    ['animal-lists', 'Gemerkte Listen', ['coll_fill.asp', 'coll_out.asp'], ['Kollektionen', 'befüllen und bearbeiten', 'ausgeben']],
  ]),

  // Reporting
  ...group('Melden', 14, [
    ['movement', 'Zugang und Abgang', ['l_beweg.asp', 'l_zuab.asp', 'bestreg_abzu.asp', 'l_uploadabzu.asp'], ['Tierbewegungen', 'Zugang', 'Abgang', 'Zu/Abgang kombiniert', 'Umbuchen', 'Verkauf', 'Zukauf'], 'partial'],
  ]),
  ...group('Melden', 15, [
    ['birth', 'Geburt', ['l_gebu.asp', 'l_gebut.asp', 'geburtsmeld.asp', 'bestreg_geb.asp'], ['Geburtsmeldung', 'Kalbung', 'Kalb'], 'partial'],
    ['ear-tag-replacement', 'Ohrmarke nachbestellen', ['l_nachb.asp', 'l_nachbt.asp'], ['Ohrmarke nachprägen', 'Nachprägung', 'verloren'], 'partial'],
    ['ear-tags', 'Ohrmarken-Vorrat', ['lomseriev.asp', 'lomserie.asp'], ['offene Ohrmarken', 'zugeteilte Ohrmarken-Serien', 'Verbrauch']],
    ['ear-tag-blocking', 'Ohrmarken sperren', ['lomsneg.asp'], ['Sperrung von Ohrmarken-Serien']],
  ]),
  ...group('Melden', 16, [
    ['death', 'Tod oder Verlust', ['l_tod.asp'], ['Verendung', 'Hausschlachtung', 'Diebstahl', 'Tötung'], 'partial'],
    ['export', 'Export', ['l_export.asp', 'l_expo.asp', 'l_zuexpo.asp'], ['Versendung', 'Ausfuhr', 'Zugang und Export/Versendung kombiniert'], 'partial'],
    ['transit', 'Transit', ['l_transit.asp', 'l_transitt.asp', 'meldungt.asp'], ['Einfuhr mit sofortiger Wiederausfuhr', 'Import', 'Meldungsübersicht für Transittiere']],
  ]),
  ...group('Melden', 21, [
    ['file-report', 'Aus Datei melden', ['l_upload1.asp'], ['Massenmeldungen per Datei', 'CSV', 'Upload'], 'partial'],
    ['file-query', 'Mit Datei abfragen', ['l_download1.asp'], ['Massenabfragen per Datei', 'CSV', 'Download']],
  ]),

  // Medicines (TAM)
  ...group('Arzneimittel', 18, [
    ['tam-usage', 'Antibiotika-Verwendung', ['tam_xabawt.2022.asp', 'tam_meldungxabaw.asp'], ['Verwendung antibakteriell wirksamer Substanzen', 'Behandlung', 'TAM'], 'new'],
    ['tam-zero-report', 'Nullmeldung', ['tam_xabawt0m.asp'], ['Fehlanzeige', 'keine Antibiotika'], 'new'],
    ['tam-herd', 'Tierbestand und Veränderungen', ['tam_bestbver.asp', 'tam_bestand_rind.asp', 'tam_bestand_rind.2022.asp', 'tam_bestand_schwein.asp', 'tam_meldungbebv.asp'], ['Bestandsveränderungen', 'aus VVVO-Meldungen'], 'new'],
    ['tam-usage-type', 'Nutzungsart', ['tam_halt.asp', 'tam_meldunghalt.asp'], ['TAM-Nutzungsart', 'Mast']],
    ['tam-declaration', 'Erklärung zu Dritten', ['tam_erkl.asp', 'tam_meldungerkl.asp'], ['Tierhalter-Erklärung', 'Tierarzt meldet']],
    ['tam-assurance', 'Versicherung gegenüber der Behörde', ['tam_have.asp', 'tam_haveh.asp', 'tam_meldunghave.asp'], ['Tierhalter-Versicherung', 'TAMG']],
    ['tam-metrics', 'Therapiehäufigkeit', ['tam_stat.asp', 'tam_meldungstat.asp'], ['Kennzahlen', 'TAM-Vorgänge', 'Statistik']],
    ['tam-medicines', 'Arzneimittel suchen', ['tam_meldungarzn.asp'], ['Zulassungsnummer', 'Medikament']],
    ['tam-profile', 'Benachrichtigungen zu Arzneimitteln', ['tam_prof.asp'], ['TAM-Profil']],
  ]),

  // Health
  ...group('Gesundheit', 19, [
    ['herd-health', 'Gesundheit im Bestand', ['bestreg_ges.asp', 'l_download5.asp'], ['Bestandsregister mit Gesundheitsdaten', 'Massenabfragen von Gesundheitsdaten'], 'new'],
    ['farm-status', 'Status des Betriebs', ['xxxbsta.asp'], ['Betriebsstatus', 'BHV1', 'Brucellose', 'Leukose', 'BVD'], 'new'],
    ['bvd-query', 'BVD-Status abfragen', ['l_download2.asp', 'l_download2b.asp'], ['Einzeltierstatus BVD', 'Betriebsstatus BVD']],
    ['bvd-procedure', 'BVD-Verfahren', ['meldungbvdt.asp', 'bvdberg.asp', 'meldungbvderg.asp'], ['Beitrittserklärungen', 'einzelner Betrieb', 'Bayern']],
    ['btv8-status', 'BTV-8-Status', ['l_downloadBtv8.asp'], ['Blauzunge', 'BTV-8 Tierstatus']],
    ['test-request', 'Untersuchung beantragen', ['untsantr1.asp', 'l_download3n.asp', 'l_download4.asp', 'untsantr1n_mon.asp', 'untauf_ke.asp'], ['Untersuchungsanträge', 'Labor', 'Probe', 'Auktionstiere', 'Schweine', 'Schafe/Ziegen', 'Geflügel']],
    ['test-results', 'Untersuchungsergebnisse', ['meldunggen.asp'], ['Meldungsübersicht Untersuchungsergebnisse', 'Befund'], 'new'],
    ['vaccination-planning', 'Impfung vorbereiten', ['impfungliste.asp', 'impf_bliste.asp', 'impauf.asp'], ['Impfliste', 'Impfblatt', 'Elektronische Impfaufträge']],
    ['vaccinations', 'Impfungen', ['meldungimpf.asp', 'meldungimpf_b.asp'], ['Meldungsübersicht Impfungen', 'Bestandsimpfungen'], 'new'],
    ['vet-procedure', 'Veterinärverfahren', ['vet_vertei.asp', 'meldungvet_vertei.asp'], ['Teilnahme', 'Verbringung']],
    ['mortality', 'Rindermortalität', ['ri_mort.asp'], ['Todesfälle', 'Betriebsjahresstatistik']],
  ]),

  // Farm
  ...group('Betrieb', 20, [
    ['farm-details', 'Betriebsdaten', ['l_betr.asp', 'l_btr.asp', 'hilfe/adressdaten.asp'], ['Adresse', 'Erweiterte Übersicht', 'Typen'], 'partial'],
    ['production-type', 'Produktionsrichtung', ['prod_richt.asp', 'meldungprod.asp'], ['Milchkühe', 'Mutterkühe', 'Statistik'], 'partial'],
    ['register-consent', 'Einverständnis zum HIT-Register', ['cc_bestrg.asp', 'meldungcc_bestrg.asp'], ['Einverständniserklärung'], 'partial'],
    ['data-sharing', 'Datenfreigabe', ['dat_freig.asp'], ['Freiwillige Datenfreigabe', 'Freigabe von Namen und Adresse'], 'new'],
    ['authorizations', 'Vollmachten', ['btr_zsv.asp', 'meldungbtr_zsv.asp', 'betrlistvm.asp', 'bvdteilb.asp'], ['Hoftierarzt', 'Terminampel', 'Vollmachtsvordrucke und Formulare'], 'partial'],
  ]),
  ...group('Betrieb', 21, [
    ['authority-addresses', 'Adressen von Ämtern', ['betrl_tx.asp', '../rs-adress.html'], ['Verwaltungsstellen', 'Regionalstelle', 'Veterinäramt', 'RS-Adressen'], 'partial'],
  ]),
  // Older programs stay in the classic view for good
  ...group('Betrieb', undefined, [
    ['milk-reduction', 'Milchverringerung 2016/17', ['prmmredfa.asp', 'prmmredza.asp', 'prmmred_meld.asp', '../infoMRED.html'], ['Beihilfeantrag', 'Förderantrag', 'Zahlungsantrag', 'Milchmengenreduzierungsprogramm']],
    ['milk-aid', 'Milchsonderbeihilfe 2017', ['prmmibe2.asp'], ['Antrag nach Milchsonderbeihilfeverordnung', 'BLE']],
    ['premiums', 'Prämienanträge bis 2005', ['prpot.asp'], ['Potentielle Prämienanträge', 'Schlachtprämie']],
    ['dairy', 'Molkerei', ['menuemol.asp'], ['Auswahlmenü Molkerei', 'Milchprämie']],
  ]),

  // Settings and account
  ...group('Einstellungen', 10, [
    ['login', 'Anmelden', ['login.asp'], ['anderer Benutzer', 'Mitbenutzer', 'Benutzer wechseln']],
    ['pin-reset', 'PIN vergessen', ['pinlost.asp'], ['PIN-Anforderung', 'Passwort vergessen']],
    ['logout', 'Abmelden', ['logoff.asp'], ['Logout']],
  ]),
  ...group('Einstellungen', 20, [
    ['pin-change', 'PIN ändern', ['l_pin.asp'], ['Passwort ändern']],
    ['profile', 'HI-Tier-Profil', ['profile.asp'], ['Benutzer- und Programm-Profil', 'Timeout', 'Downloadformat']],
    ['email', 'Mailadresse', ['btr_comm.asp', 'download/Anleitung -  Bestätigter Kommunikationskanal - PIN.pdf'], ['Bestätigter Kommunikationskanal', 'Benachrichtigungen', 'Handbuch']],
  ]),

  // Help and reference
  ...group('Hilfe', 21, [
    ['help', 'Hilfe', ['hilfe/faq.asp', 'hilfe/suchen.asp', 'hilfe/l_nachb.asp', '../infoTA.html', '/infoTA.html'], ['häufig gestellte Fragen', 'FAQ', 'Volltextsuche', 'Hilfetext', 'Tierarzneimittel']],
    ['code-lists', 'Schlüssellisten', ['codelist.asp'], ['Codes', 'Rasseschlüssel', 'Länderschlüssel']],
    ['validation-rules', 'Prüfregeln', ['plaulist.asp'], ['Plausilisten', 'Plausibilitätsprüfungen', 'Fehlernummer']],
    ['command-log', 'Technisches Protokoll', ['hitcache.asp'], ['internen Befehle', 'HitCache']],
    ['legal', 'Impressum und Datenschutz', ['/zdb-adress.html', '/zdb-datenschutz.html', '/zdb-Barrierefreiheit.html'], ['Barrierefreiheit', 'Bay.StMELF', 'Stellen der Länder']],
  ]),

  // The navigation replaces the menu pages, the old menus stay reachable in the classic view
  ...group('Hilfe', 8, [
    ['menus', 'Alle Funktionen', ['menue.asp', 'menuea.asp', 'menuetam.asp', 'menueges.asp'], ['Menü-Seite', 'Auswahlmenü', 'weitere Abfragen und Funktionen']],
  ]),
];
