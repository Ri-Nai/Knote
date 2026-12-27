import { beforeEach, expect, test, vi } from 'vitest';

import toggleLikeSongs from '../../../../src/main/core/toggleLikeSongs';

const { read, update, broadcast } = vi.hoisted(() => ({
  read: vi.fn(),
  update: vi.fn(),
  broadcast: vi.fn()
}));
vi.mock('@main/db/db', () => ({ db: { transaction: (fn: () => Promise<void>) => fn() } }));
vi.mock('@main/db/queries/songs', () => ({
  getSongFavoriteStatuses: read,
  updateSongFavoriteStatuses: update
}));
vi.mock('../../../../src/main/main', () => ({ dataUpdateEvent: broadcast }));

beforeEach(() => {
  vi.clearAllMocks();
  read.mockResolvedValue([
    { id: 3, isFavorite: true },
    { id: 4, isFavorite: false }
  ]);
});

test('explicit favourite state is idempotent and duplicates are ignored', async () => {
  expect(await toggleLikeSongs([3, 4, 4], true)).toEqual({ likes: [4], dislikes: [] });
  expect(read.mock.calls[0][0]).toEqual([3, 4]);
  expect(broadcast).toHaveBeenCalledWith('songs/likes', [4]);
  expect(await toggleLikeSongs([3, 4], false)).toEqual({ likes: [], dislikes: [3] });
  expect(update).toHaveBeenCalledTimes(2);
});

test('toggle each track separately and never report failed writes as successful', async () => {
  expect(await toggleLikeSongs([3, 4])).toEqual({ likes: [4], dislikes: [3] });
  update.mockRejectedValueOnce(new Error('write failed'));
  await expect(toggleLikeSongs([3, 4], false)).rejects.toThrow('write failed');
  expect(broadcast).toHaveBeenCalledTimes(1);
});
