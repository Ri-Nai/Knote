import { test, expect } from 'vitest';

import {
  joinQueueRows,
  movedPosition
} from '../../../../../src/renderer/src/hooks/useNeteaseQueueRows';
test('queue rows keep missing slots and repeated songs at their exact drag indices', () => {
  const local = [{ songId: 1 }] as SongData[];
  const online = [{ songId: -2 }] as NeteaseSongSummary[];
  expect(joinQueueRows([1, -3, -2, 1, 7], local, online).map((row) => row.kind)).toEqual([
    'local',
    'missing',
    'netease',
    'local',
    'missing'
  ]);
});
test('cursor follows the same occurrence through every drag direction', () => {
  for (let from = 0; from < 5; from++)
    for (let to = 0; to < 5; to++) {
      const keys = [0, 1, 2, 3, 4];
      keys.splice(to, 0, ...keys.splice(from, 1));
      for (let i = 0; i < 5; i++) expect(movedPosition(i, from, to)).toBe(keys.indexOf(i));
    }
});
