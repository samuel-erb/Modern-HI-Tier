import { type ChangeEvent, useState } from 'react';
import { errorText } from '../data/errors';
import { Choice, Select } from '../design/Field';
import { type Appearance, exportSettings, importSettings, MOTHER_AGES, type Settings as Values, type TextSize } from '../settings/settings';
import { updateSettings, useSettings } from '../settings/store';
import { MyBreeds } from './Breeds';
import { download } from './download';

const TEXT_SIZES: { value: TextSize; text: string }[] = [
  { value: 'normal', text: 'Normal' },
  { value: 'large', text: 'Groß' },
  { value: 'largest', text: 'Sehr groß' },
];

const APPEARANCES: { value: Appearance; text: string }[] = [
  { value: 'auto', text: 'Wie das Gerät' },
  { value: 'light', text: 'Hell' },
  { value: 'dark', text: 'Dunkel' },
];

export function Settings() {
  const settings = useSettings();
  const [message, setMessage] = useState<{ text: string; failed: boolean }>();

  async function save(change: (values: Values) => Values, done?: string) {
    try {
      await updateSettings(change);
      setMessage(done ? { text: done, failed: false } : undefined);
    } catch (error) {
      setMessage({ text: errorText(error), failed: true });
    }
  }

  async function restore(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const values = importSettings(await file.text());
    input.value = '';
    if (values) await save(() => values, 'Einstellungen aus der Datei übernommen.');
    else setMessage({ text: 'Das ist keine Sicherung dieser App. Es wurde nichts geändert.', failed: true });
  }

  return (
    <>
      <p className="muted">Gespeichert auf diesem Gerät, getrennt für jeden Betrieb.</p>
      <section className="settings">
        <h2>Meine Rassen</h2>
        <p className="muted">
          Nur diese Rassen erscheinen beim Melden. Entfernen blendet eine Rasse aus, Tiere und Meldungen ändern sich nicht.
        </p>
        <MyBreeds />
      </section>
      <section className="settings">
        <h2>Geburt melden</h2>
        <p className="muted">Ab diesem Alter stehen Tiere ohne Kalbung zur Wahl, wenn du die Mutter aus dem Bestand wählst.</p>
        <Select
          label="Mindestalter der Mutter"
          value={String(settings.motherAge)}
          onChoose={(months) => void save((values) => ({ ...values, motherAge: Number(months) }))}
        >
          {MOTHER_AGES.map((months) => (
            <option key={months} value={months}>
              {months} Monate
            </option>
          ))}
        </Select>
      </section>
      <section className="settings">
        <h2>Darstellung</h2>
        <Choice
          name="appearance"
          label="Farben"
          value={settings.appearance}
          options={APPEARANCES}
          onChoose={(appearance) => void save((values) => ({ ...values, appearance }))}
        />
        <Choice
          name="text-size"
          label="Schriftgröße"
          value={settings.textSize}
          options={TEXT_SIZES}
          onChoose={(textSize) => void save((values) => ({ ...values, textSize }))}
        />
        <label className="checkbox">
          <input
            type="checkbox"
            checked={settings.largeTargets}
            onChange={(event) => {
              const largeTargets = event.target.checked;
              void save((values) => ({ ...values, largeTargets }));
            }}
          />
          Große Tasten für den Stall
        </label>
      </section>
      <section className="settings">
        <h2>Sicherung</h2>
        <p className="muted">Damit nimmst du deine Einstellungen auf ein anderes Gerät mit.</p>
        <div className="row">
          <button type="button" className="button-secondary" onClick={() => download('hi-tier-einstellungen.json', 'application/json', exportSettings(settings))}>
            Als Datei sichern
          </button>
          <label className="button-secondary file">
            Aus Datei übernehmen
            <input type="file" accept="application/json,.json" onChange={(event) => void restore(event)} />
          </label>
        </div>
      </section>
      <p role="status" className={message?.failed ? 'error' : 'muted'}>
        {message?.text}
      </p>
    </>
  );
}
