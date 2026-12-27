import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import checkForNewSongs from '@main/core/checkForNewSongs';
import { saveAbortController, closeAbortController } from '@main/fs/controlAbortControllers';
import getParentFolderPaths from '@main/fs/getParentFolderPaths';
import { afterEach, expect, test, vi } from 'vitest';

const folders: { id: number; path: string; isBlacklisted?: boolean }[] = [];
const known = new Map<number, { path: string; isBlacklisted?: boolean }[]>();
const parse = vi.fn();
const remove = vi.fn();
vi.mock('@main/db/queries/folders', () => ({
  getAllFolders: () => folders,
  getFolderFromPath: (dir: string) => folders.find((f) => f.path === dir)
}));
vi.mock('@main/db/queries/songs', () => ({
  getSongsRelativeToFolder: (id: number) => known.get(id) ?? []
}));
vi.mock('@main/parseSong/parseSong', () => ({
  tryToParseSong: (...args: unknown[]) => parse(...args)
}));
vi.mock('@main/removeSongsFromLibrary', () => ({
  default: (...args: unknown[]) => remove(...args)
}));
vi.mock('@main/filesystem', () => ({ supportedMusicExtensions: ['.mp3', '.wav'] }));
vi.mock('@main/other/generatePalette', () => ({ generatePalettes: vi.fn() }));
vi.mock('@main/logger', () => ({ default: { warn: vi.fn(), error: vi.fn() } }));

afterEach(() => {
  folders.length = 0;
  known.clear();
  vi.clearAllMocks();
});

test('resync preserves offline folders, skips ignored entries and visits later empty libraries', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'knote-resync-'));
  try {
    const offline = path.join(root, 'offline');
    folders.push(
      { id: 1, path: offline },
      { id: 2, path: root },
      { id: 3, path: path.join(root, 'excluded'), isBlacklisted: true }
    );
    known.set(1, [{ path: path.join(offline, 'missing.mp3') }]);
    await fs.writeFile(path.join(root, 'A.WAV'), '');
    await fs.mkdir(path.join(root, 'fake.mp3'));
    await fs.writeFile(path.join(root, 'ignored.mp3'), '');
    known.set(2, [{ path: path.join(root, 'ignored.mp3'), isBlacklisted: true }]);
    const first = checkForNewSongs();
    expect(checkForNewSongs()).toBe(first);
    expect(await first).toBe(false);
    expect(remove).not.toHaveBeenCalled();
    expect(parse).toHaveBeenCalledTimes(1);
    expect(parse).toHaveBeenCalledWith(path.join(root, 'A.WAV'), 2, false, false);

    folders.shift();
    known.set(2, [
      { path: path.join(root, 'ignored.mp3'), isBlacklisted: true },
      { path: path.join(root, 'A.WAV') }
    ]);
    await fs.unlink(path.join(root, 'A.WAV'));
    expect(await checkForNewSongs()).toBe(true);
    expect(remove).toHaveBeenCalledWith([path.join(root, 'A.WAV')], expect.any(AbortSignal));
    expect(parse).toHaveBeenCalledTimes(1);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('replacing and closing a watcher releases only the appropriate controllers', () => {
  const a = new AbortController();
  const b = new AbortController();
  saveAbortController('/music', a);
  saveAbortController('/music', b);
  expect(a.signal.aborted).toBe(true);
  expect(b.signal.aborted).toBe(false);
  closeAbortController('/music');
  expect(b.signal.aborted).toBe(true);
  const dirs = ['/a/music', '/a/sounds', '/b/abc'].map((dir) => path.resolve(dir));
  expect(getParentFolderPaths(dirs)).toEqual([path.dirname(dirs[0]), path.dirname(dirs[2])]);
});
