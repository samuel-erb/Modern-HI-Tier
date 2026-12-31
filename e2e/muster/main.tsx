import { useState } from 'react';
import { Design } from '../../src/design/Design';
import { Dialog } from '../../src/design/Dialog';
import { Auswahl, Feld } from '../../src/design/Feld';
import { Marke } from '../../src/design/Marke';
import { ladeSchriften } from '../../src/design/schriften';
import { mount } from '../../src/mount';

const TIERE = [
  ['DE 09 000 00417', 'Alma', 'Fleckvieh'],
  ['DE 09 000 00402', 'Berta', 'Limousin'],
] as const;

/** Zeigt alle Bausteine auf einmal, nur für Tests. */
function Muster() {
  const [offen, setOffen] = useState(false);
  const [tag, setTag] = useState<'heute' | 'gestern'>('heute');
  return (
    <Design>
      <main style={{ background: 'var(--grund)', padding: 24, display: 'grid', gap: 20 }}>
        <h1>Bausteine</h1>
        <Marke nummer="DE 09 000 00417" gross />
        <div style={{ display: 'flex', gap: 12 }}>
          <button type="button" className="knopf" onClick={() => setOffen(true)}>
            Dialog öffnen
          </button>
          <button type="button" className="knopf-neben">
            Nebenaktion
          </button>
          <button type="button" className="knopf-text">
            Textaktion
          </button>
          <button type="button" className="knopf" disabled>
            Gesperrt
          </button>
        </div>
        <Feld name="nummer" beschriftung="Betriebsnummer" hinweis="12 Ziffern" fehler="Es fehlen noch Ziffern." />
        <Auswahl
          name="tag"
          beschriftung="Wann?"
          wert={tag}
          onWahl={setTag}
          optionen={[
            { wert: 'heute', text: 'Heute' },
            { wert: 'gestern', text: 'Gestern' },
          ]}
        />
        <table className="tabelle">
          <thead>
            <tr>
              <th scope="col">Ohrmarke</th>
              <th scope="col">Name</th>
              <th scope="col">Rasse</th>
            </tr>
          </thead>
          <tbody>
            {TIERE.map(([nummer, name, rasse]) => (
              <tr key={nummer}>
                <th scope="row">
                  <Marke nummer={nummer} />
                </th>
                <td>{name}</td>
                <td>{rasse}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {offen && (
          <Dialog titel="Tier entfernen?" onZu={() => setOffen(false)}>
            <button type="button" className="knopf">
              Entfernen
            </button>
          </Dialog>
        )}
      </main>
    </Design>
  );
}

void ladeSchriften();
mount(<Muster />);
