import { useState } from 'react';
import { timeAgo } from '../data/dates';
import type { Animal } from '../data/herd';
import { EarTag } from '../design/EarTag';
import { parseEarTag } from '../design/parseEarTag';
import { likelyMothers } from './birthInput';

const SHORT = 3;
const STEP = 5;

type Props = { herd: Animal[]; typed: string; date: string; onChoose: (earTag: string) => void };

/** Offers the cows that have not calved for the longest time, until a mother is entered. */
export function MotherSuggestions({ herd, typed, date, onChoose }: Props) {
  const [limit, setLimit] = useState(SHORT);
  if (parseEarTag(typed)) return null;
  const cows = likelyMothers(herd, typed, date);
  if (cows.length === 0) return null;
  return (
    <div className="suggestions">
      <p id="mother-suggestions" className="muted">
        Am längsten nicht gekalbt
      </p>
      <ul aria-labelledby="mother-suggestions">
        {cows.slice(0, limit).map(({ earTag, lastCalving }) => (
          <li key={earTag}>
            <button type="button" onClick={() => onChoose(earTag)}>
              <EarTag number={earTag} />
              <span>
                {lastCalving}
                <span className="second-line">{timeAgo(lastCalving)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {cows.length > limit && (
        <button type="button" className="button-text" onClick={() => setLimit(limit + STEP)}>
          Weitere Kühe zeigen
        </button>
      )}
    </div>
  );
}
