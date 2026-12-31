import { type KeyboardEvent, useState } from 'react';
import { Dialog } from '../design/Dialog';
import { Field } from '../design/Field';
import { parseEarTag } from '../design/parseEarTag';
import { areaHash } from './address';
import { FeatureLink } from './FeatureList';
import { animalHash } from './herdList';
import { searchActions } from './searchActions';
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
  const actions = searchActions(query);
  const matches = searchFeatures(query);
  const count = actions.length + matches.length;
  const tag = parseEarTag(query);
  return (
    <Dialog title="Suchen" onClose={onClose}>
      <div onKeyDown={handleKeys} onClick={(e) => (e.target as Element).closest('a') && onClose()}>
        <Field
          name="search"
          type="search"
          label="Was möchtest du tun?"
          hint="Funktion, alter Name oder ganze Ohrmarke"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <p role="status" className="match-count">
          {query.trim() &&
            !tag &&
            (count === 0
              ? 'Nichts gefunden. Versuche ein anderes Wort oder öffne „Alle Funktionen“.'
              : count === 1
                ? '1 Treffer'
                : `${count} Treffer`)}
        </p>
        <ul className="features">
          {tag && (
            <li>
              <a href={animalHash(query)}>
                Tier {tag.prefix} {tag.number}
              </a>
              <span className="muted">Tiere</span>
            </li>
          )}
          {actions.map(({ title, area, href }) => (
            <li key={title}>
              <a href={href}>{title}</a>
              <span className="muted">{area}</span>
            </li>
          ))}
          {matches.map((feature) => (
            <li key={feature.id}>
              {feature.status === 'new' ? (
                <a href={areaHash(feature.area)}>{feature.title}</a>
              ) : (
                <FeatureLink feature={feature} />
              )}
              <span className="muted">{feature.status === 'new' ? feature.area : `${feature.area}, klassisch`}</span>
            </li>
          ))}
        </ul>
      </div>
    </Dialog>
  );
}
