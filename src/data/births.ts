import { earTagKey } from '../design/parseEarTag';
import { HitError } from './errors';
import { openFormV1 } from './v1';
import { clean } from './v1Page';
import { cancelReport, fieldValue, sendReport, type Target } from './reporting';

export interface Birth {
  calf: string;
  mother: string;
  /** "31.12.2026" */
  date: string;
  sex: 'W' | 'M';
  /** Official name, because the V.1 form lists breeds by number and name */
  breedName: string;
  /** One of the litters the form offers */
  litter: string;
  /** Mother could not get up */
  downer: boolean;
  umbilicalHernia: boolean;
  retainedPlacenta: boolean;
  /** Codes from the extended form, empty if not stated */
  course: string;
  whereabouts: string;
  embryoTransfer: boolean;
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

/**
 * The form depends on the farm: some are asked for a multiple birth with no or yes, members of a
 * milk recording association for the size of the litter. Only these can also state the last three.
 */
const LITTERS: Record<string, Record<string, string>> = {
  radMehrling: { Nein: '0', Ja: '1' },
  radMehrladr: { Einling: '1', Zwilling: '2', Drilling: '3', Vierling: '4' },
};

export interface BirthForm {
  litters: string[];
  extended?: { courses: Option[]; whereabouts: Option[] };
}
export type Option = { value: string; text: string };

const litterField = (form: Document) => {
  const name = Object.keys(LITTERS).find((field) => form.querySelector(`input[name=${field}]`));
  if (!name) throw new HitError('unexpected', [], 'litter choices not found');
  return { name, values: LITTERS[name]! };
};

/** Options without the empty first one and without the number HI-Tier puts in front */
const readOptions = (form: Document, name: string): Option[] =>
  [...form.querySelectorAll<HTMLOptionElement>(`select[name=${name}] option`)]
    .map((option) => ({ value: option.value.trim(), text: clean(option.text).replace(/^\d+ /, '') }))
    .filter(({ value }) => value !== '');

export function readBirthForm(form: Document): BirthForm {
  const [courses, whereabouts] = [readOptions(form, 'cboVerlauf'), readOptions(form, 'cboVerbleib')];
  return {
    litters: Object.keys(litterField(form).values),
    ...(courses.length > 0 && whereabouts.length > 0 ? { extended: { courses, whereabouts } } : {}),
  };
}

export const loadBirthForm = async () => readBirthForm(await openFormV1('l_gebu.asp'));

/**
 * HI-Tier fills the form with the previous attempt, even when coming from the menu.
 * Everything visible is emptied, so nothing is reported that the user did not see.
 */
function emptied(page: Document): Record<string, string | null> {
  const values: Record<string, string | null> = {};
  for (const field of page.querySelector<HTMLInputElement>('input[name=txtGebLom]')?.form?.elements ?? []) {
    if (field instanceof HTMLSelectElement) values[field.name] = field.options[0]?.value ?? '';
    else if (field instanceof HTMLTextAreaElement) values[field.name] = '';
    else if (field instanceof HTMLInputElement && field.type === 'text') values[field.name] = '';
    else if (field instanceof HTMLInputElement && (field.type === 'radio' || field.type === 'checkbox')) values[field.name] = null;
  }
  return values;
}

function litterValue(form: Document, text: string): Record<string, string> {
  const { name, values } = litterField(form);
  if (!values[text]) throw new HitError('unexpected', [], 'litter not offered');
  return { [name]: values[text] };
}

function breedValue(form: Document, name: string): string {
  const options = [...form.querySelectorAll<HTMLOptionElement>('select[name=cboRasse] option')];
  const option = options.find(({ text }) => text.replace(/^\s*\d+\s+/, '').trim() === name);
  if (!option) throw new HitError('unexpected', [], 'breed not offered');
  return option.value;
}

export const sendBirth = (birth: Birth) =>
  sendReport(target(birth.calf), (form) => ({
    ...emptied(form),
    txtGebLom: birth.calf,
    txtGebdat: birth.date,
    txtMutterLom: birth.mother,
    cboRasse: breedValue(form, birth.breedName),
    radGeschlecht: birth.sex === 'W' ? '2' : '1',
    // HI-Tier refuses a birth without this, even for a single calf.
    ...litterValue(form, birth.litter),
    // Not ticked means not stated.
    ...(birth.downer ? { radGebFest: '1' } : {}),
    ...(birth.umbilicalHernia ? { radGebNabbr: '1' } : {}),
    ...(birth.retainedPlacenta ? { radGebNagebv: '1' } : {}),
    ...(birth.course ? { cboVerlauf: birth.course } : {}),
    ...(birth.whereabouts ? { cboVerbleib: birth.whereabouts } : {}),
    ...(birth.embryoTransfer ? { radEmbryo: '1' } : {}),
  }));

export const cancelBirth = (calf: string) => cancelReport(target(calf));
