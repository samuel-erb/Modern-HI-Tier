import { earTagKey } from '../design/parseEarTag';
import { HitError } from './errors';
import { cancelReport, fieldValue, sendReport, type Target } from './reporting';
import { openFormV1 } from './v1';
import { clean } from './v1Page';

/** Reports with which an animal leaves the farm for good. Their forms only differ in names and choices. */
export type ExitKind = 'death' | 'export';

export interface Exit {
  kind: ExitKind;
  earTag: string;
  /** "31.12.2026" */
  date: string;
  /** Cause of death or country, see loadExitChoices */
  choice: string;
}

const FORMS = {
  death: { page: 'l_tod.asp', tag: 'txtTodLom', date: 'txtTodDat', choice: 'radTodesart' },
  export: { page: 'l_export.asp', tag: 'txtExpLom', date: 'txtExpdat', choice: 'cboExpLand' },
} as const;

export type ExitChoice = { value: string; text: string };

/** HI-Tier puts the text of a radio button behind it or into the next cell. */
const radioText = (input: HTMLInputElement) =>
  clean(input.nextSibling?.textContent) || clean(input.parentElement?.nextElementSibling?.textContent);

export function readExitChoices(form: Document, kind: ExitKind): ExitChoice[] {
  const name = FORMS[kind].choice;
  const choices =
    kind === 'death'
      ? [...form.querySelectorAll<HTMLInputElement>(`input[name=${name}]`)].map((input) => ({ value: input.value, text: radioText(input) }))
      : [...form.querySelectorAll<HTMLOptionElement>(`select[name=${name}] option`)]
          .filter(({ text }) => !text.trim().startsWith('<'))
          // "040 Österreich(AT)"
          .map(({ value, text }) => ({ value, text: clean(text).replace(/^\d+ /, '').replace(/ ?(\([A-Z]{2}\))$/, ' $1') }))
          .sort((a, b) => a.text.localeCompare(b.text, 'de', { sensitivity: 'base' }));
  if (choices.length === 0 || choices.some(({ text }) => !text)) throw new HitError('unexpected', [], `choices of ${kind}`);
  return choices;
}

export const loadExitChoices = async (kind: ExitKind) => readExitChoices(await openFormV1(FORMS[kind].page), kind);

function target({ kind, earTag, date }: Omit<Exit, 'choice'>): Target {
  const form = FORMS[kind];
  return {
    page: form.page,
    search: { [form.tag]: earTag, [form.date]: date },
    match: (page) => {
      const key = fieldValue(page, 'txtKeyL');
      if (key === '') return 'none';
      return earTagKey(key) === earTagKey(earTag) && fieldValue(page, form.date) === date ? 'found' : 'other';
    },
  };
}

export const sendExit = (exit: Exit) =>
  sendReport(target(exit), () => ({ ...target(exit).search, [FORMS[exit.kind].choice]: exit.choice }));

export const cancelExit = (exit: Omit<Exit, 'choice'>) => cancelReport(target(exit));
