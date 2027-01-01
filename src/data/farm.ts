import { HitError } from './errors';
import { queryV1 } from './v1';
import { clean } from './v1Page';

/** Another farm or organization this farm is connected with */
export interface Relation {
  number: string;
  kind: string;
  name: string;
}

export interface Farm {
  /** Name, address and so on, each with its lines */
  facts: { label: string; lines: string[] }[];
  types: { name: string; status: string }[];
  /** Everyone with access, also if an authority entered it */
  authorized: Relation[];
  /** Connections under the heading HI-Tier gives them */
  relations: { title: string; entries: Relation[] }[];
}

/** Lines of a cell, which V.1 separates with br elements */
function lines(cell: Element): string[] {
  const copy = cell.cloneNode(true) as Element;
  for (const br of copy.querySelectorAll('br')) br.replaceWith('\n');
  return (copy.textContent ?? '').split('\n').map(clean).filter(Boolean);
}

const FACTS = ['Name', 'Firma', 'Adresse', 'Postanschrift', 'Sonstiges'];

export function readFarm(page: Document): Farm {
  // Only tables without further tables inside contain data.
  const tables = [...page.querySelectorAll('table')].filter((table) => !table.querySelector('table') && !table.closest('form'));
  const farm: Farm = { facts: [], types: [], authorized: [], relations: [] };
  for (const { rows } of tables) {
    const [header, ...others] = [...rows];
    const headings = [...(header?.cells ?? [])].map((cell) => clean(cell.textContent));
    if (headings[0] === 'Typ' && headings[1] === 'Bezeichnung') {
      farm.types = others.map(({ cells }) => ({ name: clean(cells[1]?.textContent), status: clean(cells[2]?.textContent).replace(/^\w+ - /, '') }));
    } else if (headings.length === 4 && headings[1] === 'Name' && headings[3] === 'Kontakt') {
      const entries = others
        .filter(({ cells }) => cells.length === 4)
        .map(({ cells }) => {
          const [, number = '', kind = ''] = /^([\d ]+?) ?(?:\((.*)\))?$/.exec(clean(cells[0]!.textContent)) ?? [];
          // Without consent every line says so.
          return { number, kind: kind.replace(/-V\.$/, '-Vollmacht'), name: [...new Set(lines(cells[1]!))].join(', ').replace(/(\[Name nicht freigegeben\] ?)+/, '') };
        });
      if (headings[0] === 'Vergebene Vollmachten') farm.authorized = entries;
      else farm.relations.push({ title: headings[0]!.replace(/ \.\.\.$/, ''), entries });
    } else {
      for (const { cells } of rows) {
        const label = clean(cells[0]?.textContent);
        const text = cells.length === 2 && FACTS.includes(label) ? lines(cells[1]!) : [];
        if (text.length > 0) farm.facts.push({ label, lines: text });
      }
    }
  }
  if (!farm.facts.some(({ label }) => label === 'Name')) throw new HitError('unexpected', [], 'farm details changed');
  return farm;
}

export const loadFarm = async (): Promise<Farm> => readFarm(await queryV1('l_betr.asp', 'kurz, nur aktuelle'));
