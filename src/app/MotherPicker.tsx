import { useState } from 'react';
import { timeAgo, timeSpan } from '../data/dates';
import type { Animal } from '../data/herd';
import { Dialog } from '../design/Dialog';
import { EarTag } from '../design/EarTag';
import { useSettings } from '../settings/store';
import { possibleMothers } from './birthInput';

type Props = { herd: Animal[]; date: string; onChoose: (earTag: string) => void };

/** Lets the user pick the mother from all animals of the herd that are old enough to calve. */
export function MotherPicker({ herd, date, onChoose }: Props) {
  const [open, setOpen] = useState(false);
  const { motherAge } = useSettings();
  const { cows, heifers } = possibleMothers(herd, date, motherAge);
  if (cows.length + heifers.length === 0) return null;

  const list = (title: string, animals: Animal[], describe: (animal: Animal) => { main: string; more?: string | undefined }) =>
    animals.length > 0 && (
      <section className="choices" aria-label={title}>
        <h3>{title}</h3>
        <ul>
          {animals.map((animal) => {
            const { main, more } = describe(animal);
            return (
              <li key={animal.earTag}>
                <button
                  type="button"
                  onClick={() => {
                    onChoose(animal.earTag);
                    setOpen(false);
                  }}
                >
                  <EarTag number={animal.earTag} />
                  <span>
                    {main}
                    {more && <span className="second-line">{more}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    );

  return (
    <>
      <button type="button" className="button-secondary" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        Mutter aus dem Bestand wählen
      </button>
      {open && (
        <Dialog title="Mutter wählen" onClose={() => setOpen(false)}>
          {list('Letzte Kalbung', cows, ({ lastCalving = '' }) => ({ main: lastCalving, more: timeAgo(lastCalving) }))}
          {list(`Noch keine Kalbung, ab ${motherAge} Monaten`, heifers, ({ born }) => ({ main: timeSpan(born) ?? 'Alter unbekannt', more: born && `geboren ${born}` }))}
        </Dialog>
      )}
    </>
  );
}
