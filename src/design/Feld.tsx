import { type ComponentProps, useId } from 'react';

type FeldProps = Omit<ComponentProps<'input'>, 'id' | 'className'> & {
  name: string;
  beschriftung: string;
  hinweis?: string | undefined;
  fehler?: string | undefined;
};

/** Eingabefeld mit fest verbundener Beschriftung, Hinweis und Fehlertext. */
export function Feld({ beschriftung, hinweis, fehler, ...input }: FeldProps) {
  const id = useId();
  const beschreibung = [hinweis && `${id}-hinweis`, fehler && `${id}-fehler`].filter(Boolean).join(' ');
  return (
    <div className="feld">
      <label htmlFor={id}>{beschriftung}</label>
      {hinweis && (
        <span id={`${id}-hinweis`} className="gedaempft">
          {hinweis}
        </span>
      )}
      <input {...input} id={id} aria-invalid={fehler ? true : undefined} aria-describedby={beschreibung || undefined} />
      {fehler && (
        <span id={`${id}-fehler`} className="fehler" role="alert">
          {fehler}
        </span>
      )}
    </div>
  );
}

type AuswahlProps<T extends string> = {
  name: string;
  beschriftung: string;
  optionen: readonly { wert: T; text: string }[];
  wert: T;
  onWahl: (wert: T) => void;
};

/** Wenige Möglichkeiten nebeneinander. Mit Pfeiltasten bedienbar, weil es echte Radiofelder sind. */
export function Auswahl<T extends string>({ name, beschriftung, optionen, wert, onWahl }: AuswahlProps<T>) {
  return (
    <fieldset className="auswahl">
      <legend>{beschriftung}</legend>
      <div>
        {optionen.map((option) => (
          <label key={option.wert}>
            <input
              type="radio"
              name={name}
              value={option.wert}
              checked={option.wert === wert}
              onChange={() => onWahl(option.wert)}
            />
            <span>{option.text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
