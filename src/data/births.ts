import { earTagKey } from '../design/parseEarTag';
import { HitError } from './errors';
import { cancelReport, fieldValue, sendReport, type Target } from './reporting';

export interface Birth {
  calf: string;
  mother: string;
  /** "31.12.2026" */
  date: string;
  sex: 'W' | 'M';
  /** Official name, because the V.1 form lists breeds by number and name */
  breedName: string;
  twin: boolean;
  /** Mother could not get up */
  downer: boolean;
  umbilicalHernia: boolean;
  retainedPlacenta: boolean;
}

/** An ear tag is given once, so it alone identifies the birth. */
const target = (calf: string): Target => ({
  page: 'l_gebu.asp',
  search: { txtGebLom: calf },
  match: (page) => {
    const key = fieldValue(page, 'txtKeyL');
    return key === '' ? 'none' : earTagKey(key) === earTagKey(calf) ? 'found' : 'other';
  },
});

function breedValue(form: Document, name: string): string {
  const options = [...form.querySelectorAll<HTMLOptionElement>('select[name=cboRasse] option')];
  const option = options.find(({ text }) => text.replace(/^\s*\d+\s+/, '').trim() === name);
  if (!option) throw new HitError('unexpected', [], 'breed not offered');
  return option.value;
}

export const sendBirth = (birth: Birth) =>
  sendReport(target(birth.calf), (form) => ({
    txtGebLom: birth.calf,
    txtGebdat: birth.date,
    txtMutterLom: birth.mother,
    cboRasse: breedValue(form, birth.breedName),
    radGeschlecht: birth.sex === 'W' ? '2' : '1',
    // HI-Tier refuses a birth without this, even for a single calf.
    radMehrling: birth.twin ? '1' : '0',
    // Not ticked means not stated, so the form keeps its own default.
    ...(birth.downer ? { radGebFest: '1' } : {}),
    ...(birth.umbilicalHernia ? { radGebNabbr: '1' } : {}),
    ...(birth.retainedPlacenta ? { radGebNagebv: '1' } : {}),
  }));

export const cancelBirth = (calf: string) => cancelReport(target(calf));
