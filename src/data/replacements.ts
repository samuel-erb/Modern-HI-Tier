import { earTagKey } from '../design/parseEarTag';
import { HitError } from './errors';
import { cancelReport, fieldValue, sendReport, type Target } from './reporting';
import { openFormV1 } from './v1';
import { clean } from './v1Page';

export interface Replacement {
  earTag: string;
  /** Both tags of the animal, or only one */
  both: boolean;
  /** Values of the form, see loadReplacementForm */
  reason: string;
  /** Conventional or electronic. Empty if the form does not ask. */
  kind: string;
}

type Option = { value: string; text: string };
export interface ReplacementForm {
  reasons: Option[];
  /** Empty if the form does not ask */
  kinds: Option[];
}

/** Choices without the placeholder such as "<Wählen Sie den Grund>" */
const readChoices = (form: Document, name: string): Option[] =>
  [...form.querySelectorAll<HTMLOptionElement>(`select[name=${name}] option`)]
    .map((option) => ({ value: option.value, text: clean(option.text) }))
    .filter(({ text }) => !text.startsWith('<'));

export function readReplacementForm(form: Document): ReplacementForm {
  const reasons = readChoices(form, 'cboBestgrnd');
  if (reasons.length === 0) throw new HitError('unexpected', [], 'reasons not found');
  return { reasons, kinds: readChoices(form, 'cboLomArtKe') };
}

export const loadReplacementForm = async () => readReplacementForm(await openFormV1('l_nachb.asp'));

const target = (earTag: string): Target => ({
  page: 'l_nachb.asp',
  search: { txtNachbLom: earTag },
  match: (page) => {
    const key = fieldValue(page, 'txtKeyL');
    return key === '' ? 'none' : earTagKey(key) === earTagKey(earTag) ? 'found' : 'other';
  },
});

export const orderReplacement = ({ earTag, both, reason, kind }: Replacement) =>
  sendReport(target(earTag), (form) => ({
    txtNachbLom: earTag,
    radBestzahl: both ? '2' : '1',
    cboBestgrnd: reason,
    ...(form.querySelector('[name=cboLomArtKe]') ? { cboLomArtKe: kind } : {}),
  }));

export const cancelReplacement = (earTag: string) => cancelReport(target(earTag));
