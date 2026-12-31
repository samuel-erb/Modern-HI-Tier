import { farben } from './farben';
import { leseOhrmarke } from './ohrmarke';

const KNOPF = { fill: farben.grund, stroke: '#9AA8A2' };

/** Zeigt ein Tier als Ohrmarke: quer für Listen, gross für die Einzelansicht. */
export function Marke({ nummer, gross = false }: { nummer: string; gross?: boolean }) {
  const marke = leseOhrmarke(nummer);
  // Lieber die Nummer im Klartext zeigen als eine falsch zerlegte Marke.
  if (!marke) return <strong>{nummer}</strong>;
  const name = `Ohrmarke ${marke.vorspann} ${marke.zahl}`;

  if (gross) {
    return (
      <svg className="marke-gross" viewBox="8 8 824 1134" role="img" aria-label={name}>
        <path
          fill={farben.marke}
          d="M420 15C511 15 585 89 585 180C585 330 680 420 790 450Q825 460 825 500L825 1085Q825 1135 775 1135L65 1135Q15 1135 15 1085L15 500Q15 460 50 450C160 420 255 330 255 180C255 89 329 15 420 15Z"
        />
        <circle cx="420" cy="180" r="98" strokeWidth="10" {...KNOPF} />
        <circle cx="420" cy="180" r="34" fill={farben.linie} />
        <g fill={farben.tinte} textAnchor="middle">
          {marke.stelle && (
            <text x="420" y="500" className="marke-text" fontSize="112" letterSpacing="4">
              {marke.stelle}
            </text>
          )}
          <text x="420" y="652" className="marke-text" fontSize="146" letterSpacing="6">
            {marke.vorspann}
          </text>
          <text x="420" y="712" className="marke-zahl" fontSize="268" transform="scale(1 1.5)">
            {marke.zahl}
          </text>
        </g>
      </svg>
    );
  }

  return (
    <svg className="marke-quer" viewBox="0 0 194 44" role="img" aria-label={name}>
      <path
        fill={farben.marke}
        d="M16 7C27 7 33 5 38 2.2Q40 1 43 1L187 1Q193 1 193 7L193 37Q193 43 187 43L43 43Q40 43 38 41.8C33 39 27 37 16 37A15 15 0 0 1 16 7Z"
      />
      <circle cx="16" cy="22" r="8" {...KNOPF} />
      <g fill={farben.tinte}>
        <text x="44" y="28" className="marke-text" fontSize="16">
          {marke.vorspann}
        </text>
        <text x="108" y="32" className="marke-zahl" fontSize="28">
          {marke.zahl}
        </text>
      </g>
    </svg>
  );
}
