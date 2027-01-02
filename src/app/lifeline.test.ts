import { expect, test } from 'vitest';
import type { Calving, LifeEvent } from '../data/animal';
import { lifeline } from './lifeline';

const event = (kind: string, date: string): LifeEvent => ({ kind, date, farm: '', severity: '0 (OK)', hint: '' });
const calf = (number: string, born: string): Calving => ({ calf: `DE 09 000 ${number}`, born, farm: '', breed: 'FL', sex: 'W' });
const LIFE = [event('GEBURT', '01.03.2020'), event('ABGANG', '05.06.2022'), event('ZUGANG', '05.06.2022'), event('TOD', '10.01.2026')];
const show = (...input: Parameters<typeof lifeline>) =>
  lifeline(...input).map((row) => ('event' in row ? row.event.kind : `${row.date} ${row.calves.length}`));

test('puts calvings in order of time and twins in one row', () => {
  const calves = [calf('00003', '01.02.2024'), calf('00002', '01.02.2024'), calf('00001', '03.04.2021')];
  expect(show(LIFE, calves)).toEqual(['GEBURT', '03.04.2021 1', 'ABGANG', 'ZUGANG', '01.02.2024 2', 'TOD']);
});

test('a calving on the day of arrival or death is placed sensibly', () => {
  expect(show(LIFE, [calf('00001', '05.06.2022'), calf('00002', '10.01.2026')])).toEqual(['GEBURT', 'ABGANG', 'ZUGANG', '05.06.2022 1', '10.01.2026 1', 'TOD']);
});

test('shows a last calving without a visible calf, but never twice', () => {
  expect(show(LIFE, [], '01.02.2024')).toContain('01.02.2024 0');
  expect(show(LIFE, [calf('00001', '01.02.2024')], '01.02.2024').filter((row) => row.startsWith('01'))).toEqual(['01.02.2024 1']);
});
