import { useState } from 'react';
import { BreedPicker } from '../../src/app/Breeds';
import { Design } from '../../src/design/Design';
import { Dialog } from '../../src/design/Dialog';
import { Choice, Field } from '../../src/design/Field';
import { EarTag } from '../../src/design/EarTag';
import { loadFonts } from '../../src/design/fonts';
import { loadSettings } from '../../src/settings/store';
import { mount } from '../../src/mount';

const ANIMALS = [
  ['DE 09 000 00417', 'Alma', 'Fleckvieh'],
  ['DE 09 000 00402', 'Berta', 'Limousin'],
] as const;

/** Shows all components at once, for tests only. */
function Samples() {
  const [open, setOpen] = useState(false);
  const [breed, setBreed] = useState('');
  const [day, setDay] = useState<'heute' | 'gestern'>('heute');
  return (
    <Design>
      <main style={{ background: 'var(--background)', padding: 24, display: 'grid', gap: 20 }}>
        <h1>Bausteine</h1>
        <EarTag number="DE 09 000 00417" large />
        <div style={{ display: 'flex', gap: 12 }}>
          <button type="button" className="button" onClick={() => setOpen(true)}>
            Dialog öffnen
          </button>
          <button type="button" className="button-secondary">
            Nebenaktion
          </button>
          <button type="button" className="button-text">
            Textaktion
          </button>
          <button type="button" className="button" disabled>
            Gesperrt
          </button>
        </div>
        <Field name="number" label="Betriebsnummer" hint="12 Ziffern" error="Es fehlen noch Ziffern." />
        <Choice
          name="day"
          label="Wann?"
          value={day}
          onChoose={setDay}
          options={[
            { value: 'heute', text: 'Heute' },
            { value: 'gestern', text: 'Gestern' },
          ]}
        />
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Ohrmarke</th>
              <th scope="col">Name</th>
              <th scope="col">Rasse</th>
            </tr>
          </thead>
          <tbody>
            {ANIMALS.map(([number, name, breed]) => (
              <tr key={number}>
                <th scope="row">
                  <EarTag number={number} />
                </th>
                <td>{name}</td>
                <td>{breed}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {open && (
          <Dialog title="Tier entfernen?" onClose={() => setOpen(false)}>
            <button type="button" className="button">
              Entfernen
            </button>
          </Dialog>
        )}
        <form aria-label="Geburt">
          <Field name="calf" label="Ohrmarke Kalb" />
          <BreedPicker value={breed} onChoose={setBreed} />
        </form>
      </main>
    </Design>
  );
}

void loadFonts();
void loadSettings();
mount(<Samples />);
