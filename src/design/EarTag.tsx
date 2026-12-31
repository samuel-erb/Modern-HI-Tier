import { colors } from './colors';
import { parseEarTag } from './parseEarTag';

const BUTTON = { fill: colors.background, stroke: '#9AA8A2' };

/** Shows an animal as its ear tag: flat for lists, large for the detail view. */
export function EarTag({ number, large = false }: { number: string; large?: boolean }) {
  const tag = parseEarTag(number);
  // Better to show the plain number than a wrongly split tag.
  if (!tag) return <strong>{number}</strong>;
  const name = `EarTagParts ${tag.prefix} ${tag.number}`;

  if (large) {
    return (
      <svg className="tag-large" viewBox="8 8 824 1134" role="img" aria-label={name}>
        <path
          fill={colors.tag}
          d="M420 15C511 15 585 89 585 180C585 330 680 420 790 450Q825 460 825 500L825 1085Q825 1135 775 1135L65 1135Q15 1135 15 1085L15 500Q15 460 50 450C160 420 255 330 255 180C255 89 329 15 420 15Z"
        />
        <circle cx="420" cy="180" r="98" strokeWidth="10" {...BUTTON} />
        <circle cx="420" cy="180" r="34" fill={colors.line} />
        <g fill={colors.ink} textAnchor="middle">
          {tag.issuer && (
            <text x="420" y="500" className="tag-text" fontSize="112" letterSpacing="4">
              {tag.issuer}
            </text>
          )}
          <text x="420" y="652" className="tag-text" fontSize="146" letterSpacing="6">
            {tag.prefix}
          </text>
          <text x="420" y="712" className="tag-number" fontSize="268" transform="scale(1 1.5)">
            {tag.number}
          </text>
        </g>
      </svg>
    );
  }

  return (
    <svg className="tag-flat" viewBox="0 0 194 44" role="img" aria-label={name}>
      <path
        fill={colors.tag}
        d="M16 7C27 7 33 5 38 2.2Q40 1 43 1L187 1Q193 1 193 7L193 37Q193 43 187 43L43 43Q40 43 38 41.8C33 39 27 37 16 37A15 15 0 0 1 16 7Z"
      />
      <circle cx="16" cy="22" r="8" {...BUTTON} />
      <g fill={colors.ink}>
        <text x="44" y="28" className="tag-text" fontSize="16">
          {tag.prefix}
        </text>
        <text x="108" y="32" className="tag-number" fontSize="28">
          {tag.number}
        </text>
      </g>
    </svg>
  );
}
