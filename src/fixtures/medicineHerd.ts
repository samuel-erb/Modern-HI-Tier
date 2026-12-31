export type Row = (string | number)[];

const row = (cells: Row, line: number) =>
  `<tr>${cells.map((cell, i) => `<td>${i % 2 ? `<input type="text" name="txt${line}x${i}" value="${cell}">` : cell}</td>`).join('')}</tr>`;

/** Rebuilds tam_bestand_rind.asp for two types of use from what it shows. Numbers alternate between proposed and stored. */
export const proposalPage = (start: Row, changes: Row[], action = 'bleibt unverändert') => `<a href="logoff.asp">Abmelden</a>
<form action="tam_bestand_rind.asp?M=TAM&TAM_GRP=1" method="POST"><select name="cboTAM_PERIOD"><option value="261">2026 / I</option><option value="262">2026 / II</option></select>
<input type="radio" name="radHaltArt" value="71"><input type="radio" name="radHaltArt" value="75" checked>
<input type="checkbox" name="chkWunschNutzArt" value="1" checked><input type="checkbox" name="chkWunschBest" value="1" checked>
<input type="checkbox" name="chkWunschVeraend" value="1" checked><input type="checkbox" name="chkWunschRegist" value="1">
<input type="submit" name="cmdSubmit" value="Anzeigen"><input type="submit" name="cmdSubmit" value="Ändern / Speichern">
<table><tr><td>Nutzungsart</td></tr>${[1, 2].map((i) => `<tr><td><table><tr><td><input type="radio" name="radAktion${i}" value="1" checked></td><td>${action}</td></tr></table></td></tr>`).join('')}</table>
<table><tr><td rowspan="2">Stichtag</td><td colspan="2">Anzahl<br>Kälber zugeg.</td><td colspan="2">Anzahl<br>Milchkühe</td></tr>
<tr><td>Soll</td><td>Ist</td><td>Soll</td><td>Ist</td></tr>${row(start, 0)}</table>
<table><tr><td rowspan="3">Datum</td><td colspan="4">Anzahl Kälber zugeg.</td><td colspan="4">Anzahl Milchkühe</td></tr>
<tr>${'<td>Bestandszugang</td><td>Bestandsabgang</td>'.repeat(2)}</tr><tr>${'<td>Soll</td><td>Ist</td>'.repeat(4)}</tr>
${changes.map((change, i) => row(change, i + 1)).join('')}</table></form>`;
