import { type ComponentProps, type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { Field } from '../design/Field';
import { complete, type Suggestion } from './completion';
import { type Loaded, Pending } from './Loaded';

type Props = Omit<ComponentProps<typeof Field>, 'value' | 'onChange' | 'children'> & {
  value: string;
  onChange: (value: string) => void;
  /** Called instead of onChange when a suggestion is chosen */
  onPick?: (tag: string) => void;
  suggestions: Loaded<Suggestion[]>;
};

/** Input for an ear tag with a list of matching ones below. The focus stays in the input, as screen readers expect. */
export function EarTagField({ value, onChange, onPick = onChange, suggestions, onKeyDown, ...field }: Props) {
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const matches = open ? complete(value, suggestions.value ?? []) : [];
  const waiting = open && value.trim() !== '' && !suggestions.value && !suggestions.error;

  useEffect(() => {
    // Not returned: newer browsers answer with a promise, which React would take for a cleanup function.
    void list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  function close() {
    setOpen(false);
    setActive(-1);
  }

  function pick(tag: string) {
    close();
    onPick(tag);
  }

  function handleKeys(event: KeyboardEvent<HTMLInputElement>) {
    const chosen = matches[active];
    if (event.key === 'ArrowDown' && !open) setOpen(true);
    else if (event.key === 'ArrowDown' && matches.length > 0) setActive((active + 1) % matches.length);
    else if (event.key === 'ArrowUp' && matches.length > 0) setActive(active <= 0 ? matches.length - 1 : active - 1);
    else if (event.key === 'Enter' && chosen) pick(chosen.tag);
    else if (event.key === 'Escape' && matches.length > 0) close();
    else return onKeyDown?.(event);
    event.preventDefault();
  }

  return (
    <Field
      {...field}
      autoComplete="off"
      role="combobox"
      aria-autocomplete="list"
      aria-expanded={matches.length > 0}
      aria-controls={matches.length > 0 ? id : undefined}
      aria-activedescendant={matches[active] ? `${id}-${active}` : undefined}
      value={value}
      onChange={(event) => {
        setOpen(true);
        setActive(-1);
        onChange(event.target.value);
      }}
      onKeyDown={handleKeys}
      onBlur={close}
    >
      {waiting && (
        <div className="completion">
          <Pending loaded={suggestions}>Ohrmarken werden geladen …</Pending>
        </div>
      )}
      {matches.length > 0 && (
        // Pressing the mouse would take the focus from the input and close the list before the click.
        <ul ref={list} id={id} className="completion" role="listbox" aria-label="Vorschläge" onMouseDown={(event) => event.preventDefault()}>
          {matches.map(({ tag, detail }, index) => (
            <li key={tag} id={`${id}-${index}`} role="option" aria-selected={index === active} onClick={() => pick(tag)}>
              {tag}
              {detail && <span className="second-line">{detail}</span>}
            </li>
          ))}
        </ul>
      )}
    </Field>
  );
}
