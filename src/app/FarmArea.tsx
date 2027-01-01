import { Fragment } from 'react';
import { loadFarm } from '../data/farm';
import { Authorizations } from './Authorizations';
import { Declarations } from './Declarations';
import { Offices } from './Offices';
import { Pending, useLoaded } from './Loaded';
import { Parts } from './Parts';

const PARTS = [
  { hash: '#/betrieb', text: 'Daten', View: Details },
  { hash: '#/betrieb/vollmachten', text: 'Vollmachten', View: Authorizations },
  { hash: '#/betrieb/angaben', text: 'Angaben', View: Declarations },
  { hash: '#/betrieb/aemter', text: 'Ämter', View: Offices },
];

export const FarmArea = () => <Parts label="Betrieb" parts={PARTS} />;

/** A heading of V.1 in words that stand on their own */
const LABELS: Record<string, string> = { Sonstiges: 'Kontakt' };

function Details() {
  const farm = useLoaded('farm', loadFarm);
  const { facts = [], types = [], relations = [] } = farm.value ?? {};
  return (
    <>
      <h2>Betriebsdaten</h2>
      <Pending loaded={farm} list>Betriebsdaten werden geladen …</Pending>
      {farm.value && (
        <>
          <dl className="facts">
            {facts.map(({ label, lines }) => (
              <Fragment key={label}>
                <dt>{LABELS[label] ?? label}</dt>
                <dd>
                  {lines.map((line, i) => (
                    <div key={i}>{line}</div>
                  ))}
                </dd>
              </Fragment>
            ))}
          </dl>
          <p className="muted">Name und Adresse ändert nur die Adressdatenstelle deines Landes.</p>
          <p>
            <a href="/ads-adress.html" target="_blank" rel="noopener">
              Adressdatenstellen anzeigen (neuer Tab)
            </a>
          </p>
          <h2>Betriebstypen</h2>
          <ul className="breeds">
            {types.map(({ name, status }) => (
              <li key={name}>
                <span>{name}</span>
                <span className="muted">{status}</span>
              </li>
            ))}
          </ul>
          {relations.map(({ title, entries }) => (
            <Fragment key={title}>
              <h2>{title}</h2>
              <ul className="breeds">
                {entries.map(({ number, kind, name }, i) => (
                  <li key={i}>
                    <span>
                      <strong>{name || number}</strong>
                      {name && <span className="second-line">{number}</span>}
                      <span className="second-line">{kind}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Fragment>
          ))}
        </>
      )}
    </>
  );
}
