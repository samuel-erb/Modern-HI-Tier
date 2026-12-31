import { type ChangeEvent, useState } from 'react';
import { errorText } from '../data/errors';
import { Choice } from '../design/Field';
import { exportSettings, importSettings, type Settings as Values, type TextSize } from '../settings/settings';
import { updateSettings, useSettings } from '../settings/store';
import { MyBreeds } from './Breeds';

const TEXT_SIZES: { value: TextSize; text: string }[] = [
  { value: 'normal', text: 'Normal' },
  { value: 'large', text: 'Groß' },
  { value: 'largest', text: 'Sehr groß' },
];

function download(settings: Values) {
  const url = URL.createObjectURL(new Blob([exportSettings(settings)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'hi-tier-neu-einstellungen.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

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
        <h2>Darstellung</h2>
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
          <button type="button" className="button-secondary" onClick={() => download(settings)}>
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
