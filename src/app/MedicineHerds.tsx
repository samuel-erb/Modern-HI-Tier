import { useState } from 'react';
import { acceptHerdProposal, type Amount, type HerdProposal, isStored, loadHerdProposal } from '../data/medicineHerd';
import { ConfirmDialog } from './ConfirmDialog';
import { Pending, useLoaded } from './Loaded';

const nothingStored = ({ herds }: HerdProposal) =>
  herds.every(({ start, changes }) => !start.stored && changes.every(({ arrived, left }) => !arrived.stored && !left.stored));

/** Shows the stored number only where it differs. */
function Count({ amount: { proposed, stored }, compare }: { amount: Amount; compare: boolean }) {
  return (
    <>
      {proposed || '0'}
      {compare && Number(proposed) !== Number(stored) && <span className="second-line">gespeichert: {stored || '0'}</span>}
    </>
  );
}

/** Number of animals per type of use, from which HI-Tier calculates how often animals are treated. */
export function MedicineHerds({ period, periodName }: { period: string; periodName: string }) {
  const [version, setVersion] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const loaded = useLoaded(`${period}-${version}`, () => loadHerdProposal(period));
  const proposal = loaded.value;
  const empty = proposal !== undefined && nothingStored(proposal);
  const stored = proposal !== undefined && isStored(proposal);

  return (
    <>
      <h2>Tierbestand</h2>
      <p>HI-Tier berechnet den Bestand aus deinen Meldungen. Gespeichert wird er erst, wenn du den Vorschlag übernimmst.</p>
      <Pending loaded={loaded} list>Tierbestand wird berechnet …</Pending>
      {proposal && (
        <>
          <p role="status">
            {stored
              ? 'Der gespeicherte Bestand stimmt mit deinen Meldungen überein.'
              : empty
                ? 'Für dieses Halbjahr ist noch kein Bestand gespeichert.'
                : 'Der gespeicherte Bestand weicht von deinen Meldungen ab.'}
          </p>
          {proposal.herds.map(({ usageType, start, changes }) => (
            <div key={usageType} className="scroll" role="region" aria-label={usageType} tabIndex={0}>
              <table className="table">
                <caption>{usageType}</caption>
                <thead>
                  <tr>
                    <th scope="col">Datum</th>
                    <th scope="col">Zugang</th>
                    <th scope="col">Abgang</th>
                    <th scope="col">Bestand</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">{proposal.date}</th>
                    <td />
                    <td />
                    <td>
                      <Count amount={start} compare={!empty} />
                    </td>
                  </tr>
                  {changes.map(({ date, arrived, left }, i) => (
                    <tr key={date}>
                      <th scope="row">{date}</th>
                      <td>
                        <Count amount={arrived} compare={!empty} />
                      </td>
                      <td>
                        <Count amount={left} compare={!empty} />
                      </td>
                      <td>
                        {changes
                          .slice(0, i + 1)
                          .reduce((sum, change) => sum + Number(change.arrived.proposed) - Number(change.left.proposed), Number(start.proposed))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
          {!stored &&
            (proposal.changesUsageTypes ? (
              <p>HI-Tier schlägt auch eine andere Nutzungsart vor. Entscheide das unter „Rinder aus Meldungen übernehmen“ in der klassischen Ansicht.</p>
            ) : (
              <button type="button" className="button" onClick={() => setConfirming(true)}>
                Vorschlag übernehmen
              </button>
            ))}
        </>
      )}
      {confirming && proposal && (
        <ConfirmDialog
          question="Tierbestand übernehmen?"
          done="Tierbestand gespeichert"
          action="Ja, Bestand speichern"
          subject={
            <>
              Halbjahr <strong>{periodName}</strong>: {proposal.herds.map(({ usageType, start }) => `${start.proposed || '0'} ${usageType}`).join(', ')}{' '}
              am {proposal.date}
            </>
          }
          send={() => acceptHerdProposal(period, proposal)}
          onClose={(changed) => {
            setConfirming(false);
            if (changed) setVersion(version + 1);
          }}
        >
          Anfangsbestand und alle gezeigten Veränderungen werden in der amtlichen Datenbank gespeichert.
          {!empty && ' Abweichende Zahlen, die dort stehen, werden überschrieben.'}
        </ConfirmDialog>
      )}
    </>
  );
}
