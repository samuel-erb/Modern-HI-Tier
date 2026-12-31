import { type KeyboardEvent, useState } from 'react';
import { Dialog } from '../design/Dialog';
import { Field } from '../design/Field';
import { FeatureLink } from './FeatureList';
import { searchFeatures } from './searchFeatures';

/** Arrow keys move between input and matches, Enter in the input opens the first match. */
function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
  const targets = [...event.currentTarget.querySelectorAll<HTMLElement>('input, a')];
  const index = targets.indexOf(event.target as HTMLElement);
  if (index < 0) return;
  if (event.key === 'Enter' && index === 0) targets[1]?.click();
  else if (event.key === 'ArrowDown') targets[index + 1]?.focus();
  else if (event.key === 'ArrowUp') targets[index - 1]?.focus();
  else return;
  event.preventDefault();
}

export function Search({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('');
  const matches = searchFeatures(query);
  return (
    <Dialog title="Suchen" onClose={onClose}>
      <div onKeyDown={handleKeys} onClick={(e) => (e.target as Element).closest('a') && onClose()}>
        <Field
          name="search"
          type="search"
          label="Was möchtest du tun?"
          hint="Alte Namen gehen auch, zum Beispiel Bestandsregister."
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <p role="status" className="match-count">
          {query.trim() &&
            (matches.length === 0
              ? 'Nichts gefunden. Versuche ein anderes Wort oder öffne „Alle Funktionen“.'
              : matches.length === 1
                ? '1 Treffer'
                : `${matches.length} Treffer`)}
        </p>
        <ul className="features">
          {matches.map((feature) => (
            <li key={feature.id}>
              <FeatureLink feature={feature} />
              <span className="muted">{feature.area}</span>
            </li>
          ))}
        </ul>
      </div>
    </Dialog>
  );
}
