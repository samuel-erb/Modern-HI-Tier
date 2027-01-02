import { expect, test } from 'vitest';
import { calvingFacts } from './calvingFacts';

const calf = (born: string) => ({ calf: 'DE 09 000 00001', born, farm: '', breed: 'FL', sex: 'W' });

test('counts twins as two calves', () => {
  const calves = [calf('12.09.2023'), calf('06.10.2024'), calf('06.10.2024')];
  expect(calvingFacts({ calvings: 2, lastCalving: '06.10.2024' }, calves)).toEqual({ calves: '3', last: '06.10.2024' });
  expect(calvingFacts(undefined, calves)).toEqual({ calves: '3', last: '06.10.2024' });
});

test('says so if the register knows of more calvings', () => {
  expect(calvingFacts({ calvings: 3, lastCalving: '01.02.2025' }, [calf('12.09.2023')])).toEqual({ calves: 'mindestens 3', last: '01.02.2025' });
});

test('no calving', () => expect(calvingFacts({ calvings: 0 }, [])).toEqual({ calves: 'keine bekannt' }));
