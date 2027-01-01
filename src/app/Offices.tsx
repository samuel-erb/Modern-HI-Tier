import { useState } from 'react';
import { loadOffices, loadOwnState, type Office, OFFICE_TYPES, STATES } from '../data/offices';
import { Field, Select } from '../design/Field';
import { Pending, useLoaded } from './Loaded';

const PAGE_SIZE = 30;

/** Finds the office in charge, starting with the veterinary offices of the own state. */
export function Offices() {
  const own = useLoaded('own-state', loadOwnState);
  return (
    <>
      <h2>Ämter und Stellen</h2>
      <Pending loaded={own} list>Adressen werden geladen …</Pending>
      {own.value !== undefined && <OfficeList ownState={own.value} />}
    </>
  );
}

const matches = (office: Office, text: string) =>
  [office.name, ...office.address].join(' ').toLowerCase().includes(text.trim().toLowerCase());

function OfficeList({ ownState }: { ownState: string }) {
  const [type, setType] = useState<string>(OFFICE_TYPES[0].value);
  const [state, setState] = useState(ownState);
  const [text, setText] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const offices = useLoaded(`${type}/${state}`, async () => (state ? loadOffices(type, state) : []));
  const found = offices.value?.filter((office) => matches(office, text)) ?? [];
  return (
    <>
      <Select label="Art" value={type} onChoose={(value) => (setType(value), setLimit(PAGE_SIZE))}>
        {OFFICE_TYPES.map((option) => (
          <option key={option.value} value={option.value}>
            {option.text}
          </option>
        ))}
      </Select>
      <Select label="Bundesland" value={state} onChoose={(value) => (setState(value), setLimit(PAGE_SIZE))}>
        {!state && <option value="">Bitte wählen</option>}
        {STATES.map((name, i) => (
          <option key={name} value={i + 1}>
            {name}
          </option>
        ))}
      </Select>
      <Field name="office" label="Ort oder Name" autoComplete="off" value={text} onChange={(event) => setText(event.target.value)} />
      <Pending loaded={offices} list>Adressen werden geladen …</Pending>
      {offices.value && state && (
        <p role="status">{found.length === 0 ? 'Keine Stelle gefunden.' : `${found.length} ${found.length === 1 ? 'Stelle' : 'Stellen'}`}</p>
      )}
      <ul className="breeds">
        {found.slice(0, limit).map((office) => (
          <li key={office.number}>
            <span>
              <strong>{office.name}</strong>
              {office.address.map((line, i) => (
                <span key={i} className="second-line">
                  {line}
                </span>
              ))}
              {office.contact.map(({ text: contact, href }, i) => (
                <span key={i} className="second-line contact">
                  {href ? <a href={href}>{contact}</a> : contact}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
      {found.length > limit && (
        <button type="button" className="button-secondary" onClick={() => setLimit(limit + PAGE_SIZE)}>
          Weitere zeigen
        </button>
      )}
      <p>
        <a href="betrl_tx.asp">Weitere Arten und Download (klassisch)</a>
      </p>
    </>
  );
}
