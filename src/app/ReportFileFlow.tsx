import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from 'react';
import { errorText, HitError } from '../data/errors';
import {
  checkReportFile,
  FILE_KINDS,
  type FileAction,
  type FileResult,
  type Job,
  type Line,
  readReportFile,
  type Remark,
  type ReportFile,
  sendReportFile,
} from '../data/reportFile';
import { Choice } from '../design/Field';
import { download } from './download';
import { Receipt } from './Receipt';
import { showFirstError } from './showFirstError';
import { type Step, Steps } from './Steps';

export const REPORT_FILE_HASH = '#/melden/datei';

const KINDS = FILE_KINDS.map(({ code, text }) => ({ value: code, text }));
type KindCode = (typeof FILE_KINDS)[number]['code'];
const ACTIONS: { value: FileAction; text: string }[] = [
  { value: 'Einfügen', text: 'Neu melden' },
  { value: 'Ändern', text: 'Ändern' },
  { value: 'Stornieren', text: 'Stornieren' },
];
const SEND: Record<FileAction, string> = { Einfügen: 'senden', Ändern: 'ändern', Stornieren: 'stornieren' };
const DONE: Record<FileAction, string> = { Einfügen: 'gespeichert', Ändern: 'geändert', Stornieren: 'storniert' };
const PREVIEW = 5;

const reports = (count: number) => `${count} ${count === 1 ? 'Meldung' : 'Meldungen'}`;

/** Sends many reports from a spreadsheet at once. */
export function ReportFileFlow() {
  const [step, setStep] = useState<Step>('enter');
  const [code, setCode] = useState<KindCode>('1');
  const [action, setAction] = useState<FileAction>('Einfügen');
  const [ignoreColumns, setIgnoreColumns] = useState(false);
  const [file, setFile] = useState<ReportFile & { name: string }>();
  const [error, setError] = useState<string>();
  const [checking, setChecking] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number }>();
  const [result, setResult] = useState<FileResult>();

  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.closest('main')?.scrollTo(0, 0);
    title.current?.focus();
  }, [step]);

  const kind = FILE_KINDS.find((entry) => entry.code === code)!;
  const job = file && { kind, action, ignoreColumns, file };

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const chosen = input.files?.[0];
    if (!chosen) return;
    setError(undefined);
    setFile({ ...readReportFile(await chosen.arrayBuffer()), name: chosen.name });
    // So the same file can be chosen again after a correction.
    input.value = '';
  }

  async function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fail = (text: string) => {
      setError(text);
      showFirstError(form);
    };
    if (!job) return fail('Wähle eine Datei aus.');
    if (job.file.lines.length === 0) return fail('In der Datei stehen keine Meldungen.');
    setError(undefined);
    setChecking(true);
    try {
      await checkReportFile(job);
      setStep('check');
    } catch (reason) {
      fail(errorText(reason));
    } finally {
      setChecking(false);
    }
  }

  async function send(current: Job, lines: Line[], earlier?: FileResult) {
    setStep('send');
    setResult(undefined);
    const show = (done: number) => setProgress({ done, total: lines.length });
    const answer = await sendReportFile(current, lines, earlier !== undefined, show);
    setProgress(undefined);
    // Confirmed questions replace the earlier ones, everything else stays.
    const kept = earlier?.remarks.filter(({ state }) => state !== 'question') ?? [];
    setResult({ ...answer, saved: answer.saved + (earlier?.saved ?? 0), remarks: [...kept, ...answer.remarks] });
  }

  return (
    <section className="settings">
      <Steps step={step} />
      <h2 ref={title} tabIndex={-1}>
        {step === 'enter' ? 'Aus Datei melden' : step === 'check' ? 'Datei prüfen' : 'Ergebnis'}
      </h2>
      {step === 'enter' && (
        <form className="settings" onSubmit={(event) => void check(event)} noValidate>
          <p>Für viele Meldungen auf einmal, zum Beispiel aus Excel oder Numbers.</p>
          <Choice name="file-kind" label="Was meldest du?" value={code} options={KINDS} onChoose={(value) => (setCode(value), setError(undefined))} />
          <Choice name="file-action" label="Was soll mit den Meldungen passieren?" value={action} options={ACTIONS} onChoose={setAction} />
          <details>
            <summary>So muss die Datei aussehen</summary>
            <p>
              Eine CSV-Datei mit Semikolon. In der ersten Zeile stehen die Spaltennamen, darunter je Zeile eine Meldung:
            </p>
            <div className="scroll" role="region" aria-label="Beispiel" tabIndex={0}>
              <pre>{`${kind.columns}\n${kind.example}`}</pre>
            </div>
            <button type="button" className="button-text" onClick={() => download(`vorlage-${kind.text.split(' ')[0]!.toLowerCase()}.csv`, 'text/csv', `${kind.columns}\r\n`)}>
              Leere Vorlage speichern
            </button>
          </details>
          <div className="row">
            <label className="button-secondary file">
              {file ? 'Andere Datei wählen' : 'Datei wählen'}
              <input type="file" accept=".csv,.txt,text/csv,text/plain" onChange={(event) => void choose(event)} />
            </label>
            {file && (
              <span role="status">
                {file.name}, {reports(file.lines.length)}
              </span>
            )}
          </div>
          <label className="checkbox">
            <input type="checkbox" checked={ignoreColumns} onChange={(event) => setIgnoreColumns(event.target.checked)} />
            Spalten ignorieren, die HI-Tier nicht braucht
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="row">
            <button type="submit" className="button" disabled={checking}>
              {checking ? 'Datei wird geprüft …' : 'Weiter zur Prüfung'}
            </button>
          </div>
          <p>
            <a href="l_upload1.asp">Andere Meldearten (klassisch)</a>
          </p>
        </form>
      )}
      {step === 'check' && job && (
        <>
          <p>
            <strong>{reports(job.file.lines.length)}</strong>: {kind.text}, {ACTIONS.find(({ value }) => value === action)?.text.toLowerCase()}
          </p>
          <p>Der Aufbau der Datei stimmt. Ob die Angaben stimmen, prüft HI-Tier erst beim Senden.</p>
          <Preview file={job.file} />
          <p className="muted">
            {action === 'Einfügen'
              ? 'Nach dem Senden stehen die Meldungen in der amtlichen Datenbank. Fragt HI-Tier bei einer Meldung nach, wird sie zunächst nicht gespeichert.'
              : 'Die Änderung gilt sofort in der amtlichen Datenbank.'}
          </p>
          <div className="row">
            <button type="button" className={action === 'Stornieren' ? 'button danger' : 'button'} onClick={() => void send(job, job.file.lines)}>
              {reports(job.file.lines.length)} {SEND[action]}
            </button>
            <button type="button" className="button-secondary" onClick={() => setStep('enter')}>
              Zurück
            </button>
          </div>
        </>
      )}
      {step === 'send' && job && (
        <>
          {progress && (
            <div className="pending">
              <p role="status">
                {progress.done} von {reports(progress.total)} verarbeitet. Lass diese Seite offen.
              </p>
            </div>
          )}
          {result && <Result job={job} result={result} onConfirm={(lines) => void send(job, lines, result)} onRestart={() => (setFile(undefined), setStep('enter'))} />}
        </>
      )}
    </section>
  );
}

function Preview({ file }: { file: ReportFile }) {
  const more = file.lines.length - PREVIEW;
  return (
    <>
      <div className="scroll" role="region" aria-label="Erste Zeilen der Datei" tabIndex={0}>
        <table className="table">
          <thead>
            <tr>
              {file.header.split(';').map((column, i) => (
                <th key={i} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {file.lines.slice(0, PREVIEW).map(({ number, text }) => (
              <tr key={number}>
                {text.split(';').map((value, i) => (
                  <td key={i} className="nowrap">
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {more > 0 && <p className="muted">und {more} weitere</p>}
    </>
  );
}

type ResultProps = { job: Job; result: FileResult; onConfirm: (lines: Line[]) => void; onRestart: () => void };

function Result({ job, result, onConfirm, onRestart }: ResultProps) {
  const { saved, remarks, stopped } = result;
  const of = (state: Remark['state']) => remarks.filter((remark) => remark.state === state);
  const questions = of('question');
  const failed = of('failed');
  const hints = of('saved');
  const text = `${reports(saved)} ${DONE[job.action]}.`;
  return (
    <>
      <div role="status">{questions.length + failed.length === 0 && !stopped ? <Receipt>{text}</Receipt> : <strong>{text}</strong>}</div>
      {stopped && (
        <p className="error" role="alert">
          {stopped.error instanceof HitError && stopped.error.kind === 'uncertain'
            ? `Bei den Zeilen ${stopped.from.number} bis ${stopped.to.number} ist unklar, ob HI-Tier sie verarbeitet hat. Sieh unter „Zuletzt gemeldet“ nach, bevor du sie noch einmal sendest. Spätere Zeilen wurden nicht gesendet.`
            : `Ab Zeile ${stopped.from.number} wurde nichts gesendet. ${errorText(stopped.error)}`}
        </p>
      )}
      <Remarks title={`HI-Tier fragt nach, noch nicht ${DONE[job.action]}`} remarks={questions} />
      {questions.length > 0 && !stopped && (
        <div className="row">
          <button type="button" className="button" onClick={() => onConfirm(questions.map(({ line }) => line))}>
            {questions.length === 1 ? 'Nachfrage bestätigen und senden' : `${questions.length} Nachfragen bestätigen und senden`}
          </button>
        </div>
      )}
      <Remarks title={`Abgelehnt, nicht ${DONE[job.action]}`} remarks={failed} />
      <Remarks title={`Mit Hinweis ${DONE[job.action]}`} remarks={hints} />
      <div className="row">
        <button type="button" className="button-secondary" onClick={onRestart}>
          Weitere Datei
        </button>
        <a href="#/heute">Zu den letzten Meldungen</a>
      </div>
    </>
  );
}

function Remarks({ title, remarks }: { title: string; remarks: Remark[] }) {
  if (remarks.length === 0) return null;
  return (
    <>
      <h3>
        {title} ({remarks.length})
      </h3>
      <ul className="breeds">
        {remarks.map(({ line, texts }) => (
          <li key={line.number}>
            <span>
              <strong>Zeile {line.number}</strong>
              <span className="second-line">{line.text.split(';').join(', ')}</span>
              {texts.map((entry, i) => (
                <span key={i} className="second-line">
                  {entry}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
