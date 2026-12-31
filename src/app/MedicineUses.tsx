import { loadCodes } from '../data/codes';
import { loadMedicineUse } from '../data/medicineUse';
import { Pending, useLoaded } from './Loaded';

const count = (value: string, one: string, many: string) => value && `${value} ${value === '1' ? one : many}`;

/** What the vet has reported. The farm can only look at it. */
export function MedicineUses({ period }: { period: string }) {
  const uses = useLoaded(period, () => loadMedicineUse(period));
  const usageTypes = useLoaded('names', () => loadCodes('TAMB_FORM'));
  // The official names end with remarks on the duty to report.
  const nameOf = (code: string) =>
    usageTypes.value?.find((type) => type.code === code)?.name.replace(/(, ggf\.| \(|, ABM-).*$/, '') ?? code;
  return (
    <>
      <h2>Vom Tierarzt gemeldete Antibiotika</h2>
      <Pending loaded={uses} list>Anwendungen werden geladen …</Pending>
      {uses.value?.length === 0 && <p>Für dieses Halbjahr ist keine Anwendung gemeldet.</p>}
      {uses.value && uses.value.length > 0 && (
        <ul className="breeds">
          {uses.value.map(({ date, medicine, usageType, animals, amount, days }, i) => (
            <li key={i}>
              <span>
                <strong>{medicine}</strong>
                <br />
                {[date, count(animals, 'Tier', 'Tiere'), amount, count(days, 'Behandlungstag', 'Behandlungstage')].filter(Boolean).join(', ')}
                <span className="second-line">{nameOf(usageType)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
