import { type ComponentProps, type KeyboardEvent, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Field } from '../design/Field';
import { complete, isEmptyTag, joinTag, splitTag, type Suggestion } from './completion';
import { CountrySelect } from './CountrySelect';
import { type Loaded, Pending } from './Loaded';

/** Safari lays its own bar over the page above the keyboard. */
const SAFARI_BAR = 100;
const SMALLEST_LIST = 120;

/** With the keyboard open there is little room, so the field moves to the top and the list ends above the keyboard. */
function makeRoom(list: HTMLElement) {
  const main = list.closest('[data-keyboard]')?.querySelector('main');
  const field = list.closest('.field');
  if (!main || !field) return;
  const zoom = list.currentCSSZoom ?? 1;
  main.scrollTop += (field.getBoundingClientRect().top - main.getBoundingClientRect().top) / zoom - 12;
  const room = main.getBoundingClientRect().bottom - list.getBoundingClientRect().top - SAFARI_BAR;
  list.style.maxHeight = `${Math.max(room / zoom, SMALLEST_LIST)}px`;
}

type Props = Omit<ComponentProps<typeof Field>, 'value' | 'onChange' | 'children'> & {
  value: string;
  onChange: (value: string) => void;
  /** Called instead of onChange when a suggestion is chosen */
  onPick?: (tag: string) => void;
  suggestions: Loaded<Suggestion[]>;
};

/** Country and digits of an ear tag, so phones can show the keys for digits, with a list of matching ones below. The focus stays in the input, as screen readers expect. */
export function EarTagField({ value, onChange, onPick = onChange, suggestions, onKeyDown, ...field }: Props) {
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const { country, digits } = splitTag(value);
  const matches = open ? complete(value, suggestions.value ?? []) : [];
  const waiting = open && !isEmptyTag(value) && !suggestions.value && !suggestions.error;

  useEffect(() => {
    // Not returned: newer browsers answer with a promise, which React would take for a cleanup function.
    void list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const showing = matches.length > 0;
  useLayoutEffect(() => {
    if (!showing) return;
    const update = () => list.current && makeRoom(list.current);
    update();
    window.visualViewport?.addEventListener('resize', update);
    return () => window.visualViewport?.removeEventListener('resize', update);
  }, [showing]);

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
      aria-expanded={showing}
      aria-controls={showing ? id : undefined}
      aria-activedescendant={matches[active] ? `${id}-${active}` : undefined}
      // Not type="number", which would drop leading zeros.
      inputMode="numeric"
      before={<CountrySelect value={country} onChoose={(code) => onChange(joinTag(code, digits))} />}
      value={digits}
      onChange={(event) => {
        setOpen(true);
        setActive(-1);
        onChange(joinTag(country, event.target.value));
      }}
      onKeyDown={handleKeys}
      onBlur={close}
    >
      {waiting && (
        <div className="completion">
          <Pending loaded={suggestions}>Ohrmarken werden geladen …</Pending>
        </div>
      )}
      {showing && (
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
