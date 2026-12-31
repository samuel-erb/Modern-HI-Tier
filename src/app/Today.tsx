import { useState } from 'react';
import type { Cell } from '../data/v1Page';
import { cancelBirth } from '../data/births';
import { cancelExit, type ExitKind } from '../data/exits';
import { cancelMovement, type Direction } from '../data/movements';
import { loadRules } from '../data/rules';
import { isLate, type Issue, loadIssues, loadNews, loadReports, type NewsItem, type Report } from '../data/today';
import { Choice } from '../design/Field';
import { linkFromV1 } from './address';
import { birthHash } from './birthInput';
import { type Cancellable, CancelReport } from './CancelReport';
import { animalHash } from './herdList';
import { exitHash } from './ExitFlow';
import { Pending, useLoaded } from './Loaded';
import { movementHash } from './movementInput';

const SHORT = 5;
const STEP = 50;

const PERIODS = [
  { value: '0', text: 'Heute' },
  { value: '30', text: '30 Tage' },
  { value: '365', text: '12 Monate' },
];

/** V.1 names the lists in the plural. */
const KINDS: Record<string, string> = {
  Geburten: 'Geburt',
  Zugänge: 'Zugang',
  Abgänge: 'Abgang',
  Todesmeldungen: 'Tod',
  'Export/Versendungsmeldungen': 'Export',
  'EU-Einfuhren': 'EU-Einfuhr',
  Importmarkierungen: 'Importmarkierung',
  Schlachtmeldungen: 'Schlachtung',
};

const REPORTS: Record<string, string> = { GEBURT: 'Geburt', ZUGANG: 'Zugang', ABGANG: 'Abgang', TOD: 'Tod', EXPORT: 'Export', IMPORT: 'Import' };

const DIRECTIONS: Record<string, Direction> = { Zugänge: 'arrival', Abgänge: 'departure' };

const EXITS: Record<string, ExitKind> = { Todesmeldungen: 'death', 'Export/Versendungsmeldungen': 'export' };

/** What is needed to cancel a report, undefined for kinds the app cannot cancel yet */
function cancellable({ kind, earTag, date }: Report): Cancellable | undefined {
  const name = KINDS[kind] ?? kind;
  if (kind === 'Geburten') return { name, earTag, date, cancel: () => cancelBirth(earTag), again: birthHash() };
  const exit = EXITS[kind];
  if (exit) return { name, earTag, date, cancel: () => cancelExit({ kind: exit, earTag, date }), again: exitHash(exit, earTag) };
  const direction = DIRECTIONS[kind];
  return direction && {
    name,
    earTag,
    date,
    cancel: () => cancelMovement({ direction, earTag, date, partner: '' }),
    again: movementHash(direction, [earTag]),
  };
}

/** Shows a few entries first and more on request. */
function useMore<T>(items: T[]) {
  const [limit, setLimit] = useState(SHORT);
  const rest = items.length - limit;
  return {
    visible: items.slice(0, limit),
    reset: () => setLimit(SHORT),
    button: rest > 0 && (
      <button type="button" className="button-secondary" onClick={() => setLimit(limit + STEP)}>
        {rest > STEP ? `${STEP} weitere zeigen` : `${rest} weitere zeigen`}
      </button>
    ),
  };
}

function ClassicLink({ cell, children, fallback }: { cell: Cell; children: string; fallback?: string }) {
  const href = cell.href && linkFromV1(cell.href, location);
  if (href) return <a href={href}>{children}</a>;
  return fallback ? <span>{fallback}</span> : null;
}

export function Today() {
  const [period, setPeriod] = useState('30');
  const issues = useLoaded('issues', loadIssues);
  const [changes, setChanges] = useState(0);
  const reports = useLoaded(`${period}/${changes}`, () => loadReports(Number(period)));
  const news = useLoaded('news', loadNews);
  return (
    <>
      <section className="settings">
        <h2>Offene Vorgänge{issues.value ? ` (${issues.value.length})` : ''}</h2>
        <Pending loaded={issues} list>Vorgänge werden geladen …</Pending>
        {issues.value && <Issues issues={issues.value} />}
      </section>
      <section className="settings">
        <h2>Zuletzt gemeldet</h2>
        <Choice name="period" label="Zeitraum" value={period} options={PERIODS} onChoose={setPeriod} />
        <Pending loaded={reports} list>Meldungen werden geladen …</Pending>
        {reports.value && <Reports key={period} reports={reports.value} onChanged={() => setChanges(changes + 1)} />}
      </section>
      <section className="settings">
        <h2>Neuigkeiten</h2>
        <Pending loaded={news} list>Neuigkeiten werden geladen …</Pending>
        {news.value && <News news={news.value} />}
      </section>
    </>
  );
}

function Issues({ issues }: { issues: Issue[] }) {
  const { visible, button } = useMore(issues);
  // Without the explanation the number stays, which is a link.
  const rules = useLoaded('rules', () => loadRules([...new Set(issues.map(({ rule }) => rule.text))].filter((rule) => /^\d+$/.test(rule))));
  if (issues.length === 0) return <p>Keine offenen Vorgänge.</p>;
  return (
    <>
      <p className="muted">HI-Tier berechnet Vorgänge nur einmal am Tag neu. Korrigierte Meldungen stehen deshalb noch bis morgen hier.</p>
      <ul className="breeds">
        {visible.map((issue) => {
          const report = REPORTS[issue.report.text] ?? issue.report.text;
          return (
            <li key={issue.id.text + issue.rule.text + issue.earTag}>
              <span>
                <strong>
                  {report} am {issue.date}
                </strong>
                <br />
                <a href={animalHash(issue.earTag)}>{issue.earTag}</a>
                {rules.value?.get(issue.rule.text)}
              </span>
              <span className="muted">{issue.severity}</span>
              <ClassicLink cell={issue.rule} fallback={`Regel ${issue.rule.text}`}>{`Regel ${issue.rule.text}`}</ClassicLink>
              <ClassicLink cell={issue.id}>Bearbeiten</ClassicLink>
            </li>
          );
        })}
      </ul>
      {button}
    </>
  );
}

function Reports({ reports, onChanged }: { reports: Report[]; onChanged: () => void }) {
  const [cancelling, setCancelling] = useState<Cancellable>();
  const [onlyLate, setOnlyLate] = useState(false);
  const late = reports.filter(isLate);
  const { visible, button, reset } = useMore(onlyLate ? late : reports);
  if (reports.length === 0) return <p>Keine Meldungen in diesem Zeitraum.</p>;
  return (
    <>
      <p role="status">
        {reports.length === 1 ? '1 Meldung' : `${reports.length} Meldungen`}, davon {late.length} nach mehr als sieben Tagen
      </p>
      {late.length > 0 && (
        <label className="checkbox">
          <input
            type="checkbox"
            checked={onlyLate}
            onChange={(event) => {
              setOnlyLate(event.target.checked);
              reset();
            }}
          />
          Nur verspätete zeigen
        </label>
      )}
      <ul className="breeds">
        {visible.map((report, i) => (
          <li key={i}>
            <span>
              <strong>
                {KINDS[report.kind] ?? report.kind} am {report.date}
              </strong>
              <br />
              <a href={animalHash(report.earTag)}>{report.earTag}</a>
            </span>
            <span className={isLate(report) ? 'error' : 'muted'}>
              gemeldet am {report.reported}
              {isLate(report) && `, nach ${report.delay} Tagen`}
            </span>
            {cancellable(report) && (
              <button
                type="button"
                className="button-text quiet"
                aria-label={`${KINDS[report.kind]} von ${report.earTag} am ${report.date} stornieren`}
                onClick={() => setCancelling(cancellable(report))}
              >
                Stornieren
              </button>
            )}
          </li>
        ))}
      </ul>
      {button}
      {cancelling && (
        <CancelReport
          report={cancelling}
          onClose={(cancelled) => {
            setCancelling(undefined);
            if (cancelled) onChanged();
          }}
        />
      )}
    </>
  );
}

function News({ news }: { news: NewsItem[] }) {
  const { visible, button } = useMore(news);
  if (news.length === 0) return <p>Keine Neuigkeiten.</p>;
  return (
    <>
      <ul className="news">
        {visible.map((item, i) => (
          <li key={i}>
            <span className="muted">{item.date}</span>
            <p>{item.text}</p>
            {item.links.map((link) => (
              <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
                {link.text} (neuer Tab)
              </a>
            ))}
          </li>
        ))}
      </ul>
      {button}
    </>
  );
}
