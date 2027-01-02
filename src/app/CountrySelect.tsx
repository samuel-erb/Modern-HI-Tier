/** Countries whose cattle may be traded in the EU, by their code on the ear tag */
const CODES = 'AT BE BG CH CY CZ DK EE ES FI FR GB GR HR HU IE IT LI LT LU LV MT NL NO PL PT RO SE SI SK'.split(' ');

const names = new Intl.DisplayNames('de', { type: 'region' });
const byName = CODES.map((code) => ({ code, name: names.of(code) ?? code })).sort((a, b) => a.name.localeCompare(b.name, 'de'));
const COUNTRIES = [{ code: 'DE', name: 'Deutschland' }, ...byName];

/** Shows only the code to save room. The invisible select above it opens the list with the full names. */
export function CountrySelect({ value, onChoose }: { value: string; onChoose: (code: string) => void }) {
  const known = COUNTRIES.some(({ code }) => code === value);
  return (
    <div className="country">
      <span aria-hidden="true">{value}</span>
      <select aria-label="Ländercode" value={value} onChange={(event) => onChoose(event.target.value)}>
        {!known && <option>{value}</option>}
        {COUNTRIES.map(({ code, name }) => (
          <option key={code} value={code}>
            {code} {name}
          </option>
        ))}
      </select>
    </div>
  );
}
