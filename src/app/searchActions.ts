import type { Area } from '../catalog/catalog';
import { areaHash } from './address';
import { birthHash } from './birthInput';
import { exitHash } from './ExitFlow';
import { movementHash } from './movementInput';
import { replacementHash } from './ReplacementFlow';
import { normalize } from './searchFeatures';

export interface Action {
  title: string;
  area: Area;
  href: string;
  terms: string;
}

/** What the app does itself. The search offers it before the classic pages. */
const actions: Action[] = [
  { title: 'Geburt melden', area: 'Melden', href: birthHash(), terms: 'Kalb Kalbung Geburtsmeldung' },
  { title: 'Abgang melden', area: 'Melden', href: movementHash('departure'), terms: 'Verkauf verkauft Tierbewegung' },
  { title: 'Zugang melden', area: 'Melden', href: movementHash('arrival'), terms: 'Kauf gekauft Zukauf Tierbewegung' },
  { title: 'Tod oder Verlust melden', area: 'Melden', href: exitHash('death'), terms: 'Verendung verendet Hausschlachtung Diebstahl Tötung' },
  { title: 'Export melden', area: 'Melden', href: exitHash('export'), terms: 'Ausfuhr Versendung' },
  { title: 'Ohrmarke nachbestellen', area: 'Melden', href: replacementHash(), terms: 'verloren Ersatz Nachprägung nachprägen' },
  { title: 'Aus Datei melden', area: 'Melden', href: '#/melden/datei', terms: 'Massenmeldung CSV Excel Upload hochladen viele Meldungen' },
  { title: 'Tiere nach Ergebnis', area: 'Gesundheit', href: areaHash('Gesundheit'), terms: 'Status BVD BHV1 Leukose Brucellose Paratuberkulose Gesundheit im Bestand' },
  { title: 'Untersuchungsergebnisse', area: 'Gesundheit', href: '#/gesundheit/befunde', terms: 'Befund Labor Probe Blut Milch' },
  { title: 'Impfungen', area: 'Gesundheit', href: '#/gesundheit/impfungen', terms: 'geimpft Impfstoff Bestandsimpfungen Blauzunge' },
  { title: 'Status des Betriebs', area: 'Gesundheit', href: '#/gesundheit/betrieb', terms: 'Betriebsstatus BVD BHV1 Leukose Brucellose' },
  { title: 'Betriebsdaten', area: 'Betrieb', href: areaHash('Betrieb'), terms: 'Adresse Name Stammdaten Betriebstyp' },
  { title: 'Vollmachten', area: 'Betrieb', href: '#/betrieb/vollmachten', terms: 'Tierarzt Hoftierarzt bevollmächtigen erteilen widerrufen Zugriff' },
  { title: 'Produktionsrichtung, Kontrollen und Datenfreigabe', area: 'Betrieb', href: '#/betrieb/angaben', terms: 'Milchkühe Mutterkühe Mast Bio öko Einverständnis HIT-Register Freigabe Name Adresse' },
  { title: 'Adressen von Ämtern', area: 'Betrieb', href: '#/betrieb/aemter', terms: 'Veterinäramt Regionalstelle Adressdatenstelle Tierseuchenkasse Landwirtschaftsamt Telefon Kontakt' },
  { title: 'Meine Rassen', area: 'Einstellungen', href: areaHash('Einstellungen'), terms: 'Rasse hinzufügen Einstellungen' },
  { title: 'Schriftgröße und Tasten', area: 'Einstellungen', href: areaHash('Einstellungen'), terms: 'Darstellung Schrift größer Einstellungen' },
  { title: 'Einstellungen sichern', area: 'Einstellungen', href: areaHash('Einstellungen'), terms: 'Sicherung Datei übernehmen anderes Gerät' },
];

export function searchActions(query: string): Action[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return actions.filter(({ title, terms }) => words.every((word) => normalize(`${title} ${terms}`).includes(word)));
}
