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
  /** One of the texts from loadLitterChoices */
  litter: string;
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

/** Text behind a radio button, up to the next one */
function textAfter(input: Element): string {
  let text = '';
  for (let node = input.nextSibling; node; node = node.nextSibling) {
    if (node instanceof Element && (node.matches('input') || node.querySelector('input'))) break;
    text += node.textContent;
  }
  return clean(text) || clean(input.closest('label')?.textContent);
}

/**
 * The form depends on the farm: some are asked for a multiple birth with no or yes,
 * members of a milk recording association for single, twin, triplet or quadruplet.
 */
export function readLitterChoices(form: Document): { text: string; name: string; value: string }[] {
  const radios = [...form.querySelectorAll<HTMLInputElement>('input[type=radio]')];
  const yesNo = radios.filter(({ name }) => name === 'radMehrling');
  if (yesNo.length > 0) return yesNo.map(({ name, value }) => ({ name, value, text: value === '1' ? 'Ja' : 'Nein' }));
  const single = radios.find((input) => textAfter(input) === 'Einling');
  if (!single) throw new HitError('unexpected', [], 'litter choices not found');
  return radios.filter(({ name }) => name === single.name).map((input) => ({ name: input.name, value: input.value, text: textAfter(input) }));
}

export const loadLitterChoices = async () => readLitterChoices(await openFormV1('l_gebu.asp')).map(({ text }) => text);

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
  const choice = readLitterChoices(form).find((other) => other.text === text);
  if (!choice) throw new HitError('unexpected', [], 'litter not offered');
  return { [choice.name]: choice.value };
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
  }));

export const cancelBirth = (calf: string) => cancelReport(target(calf));
