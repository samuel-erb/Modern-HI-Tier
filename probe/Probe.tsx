import { type FormEvent, useEffect, useRef, useState } from 'react';
import atkinson from '@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2?inline';
import barlow from '@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2?inline';
import { endpoints, type CheckResult, loadFont, checkRest, checkV1 } from './checks';

const STEP_NAMES = { display: 'Anzeige', fonts: 'Schriften', v1: 'V.1-Abruf', rest: 'REST-Login' };
type Step = keyof typeof STEP_NAMES;

const CSS = `
  .probe { position: fixed; inset: 0; z-index: 2147483647; overflow: auto; box-sizing: border-box;
    padding: 24px max(24px, calc((100% - 640px) / 2)); background: #F3F6F5; color: #16241F; font: 18px/1.5 'Probe Atkinson', system-ui, sans-serif; }
  h1 { font-size: 28px; line-height: 1.2; }
  li { margin-block: 8px; }
  .tag { display: inline-block; padding: 4px 14px; background: #FFC91F; border-radius: 6px;
    font: 600 32px/1.2 'Probe Barlow', sans-serif; }
  label { display: block; margin-block: 12px; }
  input { display: block; box-sizing: border-box; width: 100%; min-height: 44px; padding: 8px; font: inherit;
    border: 1px solid #16241F; border-radius: 6px; background: #FFFFFF; color: inherit; }
  button { min-height: 44px; margin: 0 8px 8px 0; padding: 8px 16px; font: inherit; border: 0; border-radius: 6px;
    background: #1F6B4A; color: #FFFFFF; cursor: pointer; }
  button:disabled { background: #5B6B65; cursor: default; }
  :focus-visible { outline: 3px solid #16241F; outline-offset: 2px; }
  textarea { box-sizing: border-box; width: 100%; font: 14px/1.4 monospace; }
`;

const toFailure = (error: unknown): CheckResult => ({
  ok: false,
  text: error instanceof Error ? error.name : 'Unbekannter Fehler',
});

export function Probe() {
  const [open, setOpen] = useState(true);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<Partial<Record<Step, CheckResult>>>({});
  const surface = useRef<HTMLDivElement>(null);
  const record = (step: Step, result: CheckResult) =>
    setResults((previous) => ({ ...previous, [step]: result }));

  useEffect(() => {
    const element = surface.current;
    if (element) {
      const styles = getComputedStyle(element);
      const { width, height } = element.getBoundingClientRect();
      const ok =
        styles.backgroundColor === 'rgb(243, 246, 245)' &&
        width >= document.documentElement.clientWidth &&
        height >= window.innerHeight - 1;
      record('display', { ok, text: `${Math.round(width)} × ${Math.round(height)} px, eigene Farben ${styles.backgroundColor}` });
    }
    Promise.all([
      loadFont('Probe Atkinson', atkinson, '200 800'),
      loadFont('Probe Barlow', barlow, '600'),
    ])
      .then(() => ({ ok: true, text: 'Beide Schriften geladen' }), toFailure)
      .then((result) => record('fonts', result));
  }, []);

  async function run(step: Step, check: Promise<CheckResult>) {
    setBusy(true);
    record(step, await check.catch(toFailure));
    setBusy(false);
  }

  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const data = new FormData(formElement);
    formElement.reset();
    void run(
      'rest',
      checkRest(fetch.bind(window), {
        farm: String(data.get('farm')),
        subUser: String(data.get('subUser')).trim(),
        pin: String(data.get('pin')),
      }),
    );
  }

  if (!open) {
    return (
      <>
        <style>{CSS}</style>
        <button
          type="button"
          style={{ position: 'fixed', insetInlineEnd: 16, insetBlockEnd: 16, zIndex: 2147483647 }}
          onClick={() => setOpen(true)}
        >
          Probe öffnen
        </button>
      </>
    );
  }

  const isTest = endpoints(location.pathname).system === 'HitTest';
  const system = `${isTest ? 'Testdatenbank' : 'Echtbetrieb'} auf ${location.host}`;
  const report = [
    system,
    navigator.userAgent,
    ...(Object.keys(STEP_NAMES) as Step[]).map((step) => {
      const result = results[step];
      return `${STEP_NAMES[step]}: ${result ? `${result.ok ? 'OK' : 'FEHLER'}, ${result.text}` : 'offen'}`;
    }),
  ].join('\n');

  return (
    <div className="probe" ref={surface}>
      <style>{CSS}</style>
      <h1>Modern-HI-Tier: Machbarkeitsprobe</h1>
      <p>
        <strong>Du bist hier: {system}.</strong>
      </p>
      <p>Diese Probe liest nur. Sie sendet keine Meldungen und ändert nichts in HI-Tier.</p>
      <p>
        Schriftprobe: <span className="tag">DE 09 000 00001</span> Il1 O0 äöüß
      </p>
      <ul aria-live="polite">
        {(Object.keys(STEP_NAMES) as Step[]).map((step) => {
          const result = results[step];
          return (
            <li key={step}>
              <strong>{STEP_NAMES[step]}:</strong>{' '}
              {result ? `${result.ok ? 'OK' : 'Fehler'}. ${result.text}` : 'noch offen'}
            </li>
          );
        })}
      </ul>
      {!isTest && (
        <p>
          Hier wird nichts geprüft. <a href="/HitTest/login.asp">Zur Testdatenbank wechseln</a>
        </p>
      )}
      <button type="button" disabled={busy || !isTest} onClick={() => void run('v1', checkV1(fetch.bind(window)))}>
        V.1-Abruf prüfen
      </button>
      <button type="button" onClick={() => setOpen(false)}>
        HI-Tier anzeigen
      </button>
      <h2>REST-Login prüfen</h2>
      <p>Die PIN geht einmal direkt an HI-Tier und wird nicht gespeichert. Es gibt nur einen Versuch pro Klick.</p>
      <form onSubmit={signIn} autoComplete="off">
        <label>
          Betriebsnummer (12 Ziffern)
          <input name="farm" inputMode="numeric" autoComplete="off" required />
        </label>
        <label>
          Mitbenutzer (meist leer)
          <input name="subUser" autoComplete="off" />
        </label>
        <label>
          PIN
          <input name="pin" type="password" autoComplete="off" required />
        </label>
        <button type="submit" disabled={busy || !isTest}>
          REST-Login prüfen
        </button>
      </form>
      <h2>Bericht zum Kopieren</h2>
      <textarea readOnly rows={8} value={report} aria-label="Bericht zum Kopieren" />
    </div>
  );
}
