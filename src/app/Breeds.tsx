import { useEffect, useState } from 'react';
import { loadBreeds, suggestBreeds } from '../data/breeds';
import type { Code } from '../data/codes';
import { errorText } from '../data/errors';
import { Dialog } from '../design/Dialog';
import { Choice, Field } from '../design/Field';
import { updateSettings, useSettings, useSettingsLoaded } from '../settings/store';
import { normalize } from './searchFeatures';

const MAX_MATCHES = 8;

export function useBreeds() {
  const [breeds, setBreeds] = useState<Code[]>([]);
  const [error, setError] = useState<string>();
  useEffect(() => {
    loadBreeds().then(setBreeds, (reason: unknown) => setError(errorText(reason)));
  }, []);
  return { breeds, error, nameOf: (code: string) => breeds.find((breed) => breed.code === code)?.name ?? code };
}

/** Manages the breeds of the farm. Used in the settings and, as a dialog, from within forms. */
export function MyBreeds({ onAdded }: { onAdded?: (code: string) => void }) {
  const own = useSettings().breeds;
  const { breeds, error: listError, nameOf } = useBreeds();
  const [query, setQuery] = useState('');
  const [suggestion, setSuggestion] = useState<string[]>();
  const [error, setError] = useState<string>();
  const undecided = useSettingsLoaded() && own === undefined;

  // Only settings suggest breeds. In a form the user is looking for one breed.
  const wantsSuggestion = undecided && !onAdded;
  useEffect(() => {
    if (wantsSuggestion) suggestBreeds().then(setSuggestion, (reason: unknown) => setError(errorText(reason)));
  }, [wantsSuggestion]);

  async function change(edit: (codes: string[]) => string[]) {
    try {
      await updateSettings((settings) => ({ ...settings, breeds: edit(settings.breeds ?? []) }));
      setError(undefined);
      return true;
    } catch (reason) {
      setError(errorText(reason));
      return false;
    }
  }

  async function add(code: string) {
    if (await change((codes) => [...codes.filter((other) => other !== code), code])) {
      setQuery('');
      onAdded?.(code);
    }
  }

  const words = normalize(query).trim();
  const matches = words
    ? breeds.filter(({ code, name }) => !own?.includes(code) && (normalize(name).includes(words) || normalize(code) === words))
    : [];
  const problem = error ?? listError;

  return (
    <div className="settings">
      {wantsSuggestion && suggestion && suggestion.length > 0 && (
        <div className="row">
          <p>In deinem Bestand: {suggestion.map(nameOf).join(', ')}</p>
          <button type="button" className="button" onClick={() => void change(() => suggestion)}>
            Diese Rassen übernehmen
          </button>
        </div>
      )}
      {own && own.length > 0 && !onAdded && (
        <ul className="breeds">
          {own.map((code, index) => (
            <li key={code}>
              <span>
                <strong>{nameOf(code)}</strong> <span className="muted">{code}</span>
              </span>
              {index === 0 ? (
                <span className="muted">Standard</span>
              ) : (
                <button
                  type="button"
                  className="button-text"
                  aria-label={`${nameOf(code)} als Standard`}
                  onClick={() => void change((codes) => [code, ...codes.filter((other) => other !== code)])}
                >
                  Als Standard
                </button>
              )}
              <button
                type="button"
                className="button-text"
                aria-label={`${nameOf(code)} entfernen`}
                onClick={() => void change((codes) => codes.filter((other) => other !== code))}
              >
                Entfernen
              </button>
            </li>
          ))}
        </ul>
      )}
      <Field
        name="breed-search"
        type="search"
        label="Rasse hinzufügen"
        hint="Name oder Kürzel, zum Beispiel Limousin oder LIM"
        autoComplete="off"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        // The search may be open within a form, which Enter would submit.
        onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
      />
      <p role="status" className="muted">
        {words && breeds.length > 0 && (matches.length === 0 ? 'Keine weitere Rasse gefunden.' : `${matches.length} gefunden`)}
      </p>
      {matches.length > 0 && (
        <ul className="breeds">
          {matches.slice(0, MAX_MATCHES).map(({ code, name }) => (
            <li key={code}>
              <span>
                {name} <span className="muted">{code}</span>
              </span>
              <button type="button" className="button-text" aria-label={`${name} hinzufügen`} onClick={() => void add(code)}>
                Hinzufügen
              </button>
            </li>
          ))}
        </ul>
      )}
      {problem && (
        <p className="error" role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}

/** Offers the breeds of the farm. Adding another one opens on top, so the form keeps its input. */
export function BreedPicker({ value, onChoose }: { value: string; onChoose: (code: string) => void }) {
  const own = useSettings().breeds ?? [];
  const { nameOf } = useBreeds();
  const [adding, setAdding] = useState(false);
  return (
    <div className="settings">
      {own.length > 0 && (
        <Choice
          name="breed"
          label="Rasse"
          value={value}
          onChoose={onChoose}
          options={own.map((code) => ({ value: code, text: nameOf(code) }))}
        />
      )}
      <button type="button" className="button-text" onClick={() => setAdding(true)}>
        {own.length > 0 ? 'Weitere hinzufügen' : 'Rasse auswählen'}
      </button>
      {adding && (
        <Dialog title="Meine Rassen" onClose={() => setAdding(false)}>
          <MyBreeds
            onAdded={(code) => {
              onChoose(code);
              setAdding(false);
            }}
          />
        </Dialog>
      )}
    </div>
  );
}
