import { type FormEvent, useEffect, useRef, useState } from 'react';
import atkinson from '@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2?inline';
import barlow from '@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2?inline';
import { adressen, type Ergebnis, ladeSchrift, pruefeRest, pruefeV1 } from './pruefungen';

const NAMEN = { anzeige: 'Anzeige', schriften: 'Schriften', v1: 'V.1-Abruf', rest: 'REST-Login' };
type Schritt = keyof typeof NAMEN;

const CSS = `
  .probe { position: fixed; inset: 0; z-index: 2147483647; overflow: auto; box-sizing: border-box;
    padding: 24px max(24px, calc((100% - 640px) / 2)); background: #F3F6F5; color: #16241F; font: 18px/1.5 'Probe Atkinson', system-ui, sans-serif; }
  h1 { font-size: 28px; line-height: 1.2; }
  li { margin-block: 8px; }
  .marke { display: inline-block; padding: 4px 14px; background: #FFC91F; border-radius: 6px;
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

const alsFehler = (fehler: unknown): Ergebnis => ({
  ok: false,
  text: fehler instanceof Error ? fehler.name : 'Unbekannter Fehler',
});

export function Probe() {
  const [offen, setOffen] = useState(true);
  const [laeuft, setLaeuft] = useState(false);
  const [ergebnisse, setErgebnisse] = useState<Partial<Record<Schritt, Ergebnis>>>({});
  const flaeche = useRef<HTMLDivElement>(null);
  const merke = (schritt: Schritt, ergebnis: Ergebnis) =>
    setErgebnisse((alt) => ({ ...alt, [schritt]: ergebnis }));

  useEffect(() => {
    const element = flaeche.current;
    if (element) {
      const stil = getComputedStyle(element);
      const { width, height } = element.getBoundingClientRect();
      const ok =
        stil.backgroundColor === 'rgb(243, 246, 245)' &&
        width >= document.documentElement.clientWidth &&
        height >= window.innerHeight - 1;
      merke('anzeige', { ok, text: `${Math.round(width)} × ${Math.round(height)} px, eigene Farben ${stil.backgroundColor}` });
    }
    Promise.all([
      ladeSchrift('Probe Atkinson', atkinson, '200 800'),
      ladeSchrift('Probe Barlow', barlow, '600'),
    ])
      .then(() => ({ ok: true, text: 'Beide Schriften geladen' }), alsFehler)
      .then((ergebnis) => merke('schriften', ergebnis));
  }, []);

  async function starte(schritt: Schritt, pruefung: Promise<Ergebnis>) {
    setLaeuft(true);
    merke(schritt, await pruefung.catch(alsFehler));
    setLaeuft(false);
  }

  function anmelden(ereignis: FormEvent<HTMLFormElement>) {
    ereignis.preventDefault();
    const formular = ereignis.currentTarget;
    const daten = new FormData(formular);
    formular.reset();
    void starte(
      'rest',
      pruefeRest(fetch.bind(window), {
        betrieb: String(daten.get('betrieb')),
        mitbenutzer: String(daten.get('mitbenutzer')).trim(),
        pin: String(daten.get('pin')),
      }),
    );
  }

  if (!offen) {
    return (
      <>
        <style>{CSS}</style>
        <button
          type="button"
          style={{ position: 'fixed', insetInlineEnd: 16, insetBlockEnd: 16, zIndex: 2147483647 }}
          onClick={() => setOffen(true)}
        >
          Probe öffnen
        </button>
      </>
    );
  }

  const system = adressen(location.pathname).system === 'HitTest' ? 'Testdatenbank' : 'Echtbetrieb';
  const bericht = [
    system,
    navigator.userAgent,
    ...(Object.keys(NAMEN) as Schritt[]).map((schritt) => {
      const ergebnis = ergebnisse[schritt];
      return `${NAMEN[schritt]}: ${ergebnis ? `${ergebnis.ok ? 'OK' : 'FEHLER'}, ${ergebnis.text}` : 'offen'}`;
    }),
  ].join('\n');

  return (
    <div className="probe" ref={flaeche}>
      <style>{CSS}</style>
      <h1>HI-Tier neu: Machbarkeitsprobe</h1>
      <p>
        <strong>Du bist hier: {system}.</strong>
      </p>
      <p>Diese Probe liest nur. Sie sendet keine Meldungen und ändert nichts in HI-Tier.</p>
      <p>
        Schriftprobe: <span className="marke">DE 09 000 00001</span> Il1 O0 äöüß
      </p>
      <ul aria-live="polite">
        {(Object.keys(NAMEN) as Schritt[]).map((schritt) => {
          const ergebnis = ergebnisse[schritt];
          return (
            <li key={schritt}>
              <strong>{NAMEN[schritt]}:</strong>{' '}
              {ergebnis ? `${ergebnis.ok ? 'OK' : 'Fehler'}. ${ergebnis.text}` : 'noch offen'}
            </li>
          );
        })}
      </ul>
      <button type="button" disabled={laeuft} onClick={() => void starte('v1', pruefeV1(fetch.bind(window)))}>
        V.1-Abruf prüfen
      </button>
      <button type="button" onClick={() => setOffen(false)}>
        HI-Tier anzeigen
      </button>
      <h2>REST-Login prüfen</h2>
      <p>Die PIN geht einmal direkt an HI-Tier und wird nicht gespeichert. Es gibt nur einen Versuch pro Klick.</p>
      <form onSubmit={anmelden} autoComplete="off">
        <label>
          Betriebsnummer (12 Ziffern)
          <input name="betrieb" inputMode="numeric" autoComplete="off" required />
        </label>
        <label>
          Mitbenutzer (meist leer)
          <input name="mitbenutzer" autoComplete="off" />
        </label>
        <label>
          PIN
          <input name="pin" type="password" autoComplete="off" required />
        </label>
        <button type="submit" disabled={laeuft}>
          REST-Login prüfen
        </button>
      </form>
      <h2>Bericht zum Kopieren</h2>
      <textarea readOnly rows={8} value={bericht} aria-label="Bericht zum Kopieren" />
    </div>
  );
}
