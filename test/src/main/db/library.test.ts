import path from 'node:path';

import {
  getAllFolderStructures,
  getAllMusicFolders,
  saveAllFolderStructures
} from '@db/queries/folders';
import { createPlaylist, linkSongsWithPlaylist, getPlaylistById } from '@db/queries/playlists';
import { getSongsInFolders } from '@db/queries/songs';
import * as schema from '@db/schema';
import { PGlite } from '@electric-sql/pglite';
import { citext } from '@electric-sql/pglite/contrib/citext';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import removeMusicFolder from '@main/core/removeMusicFolder';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';

vi.mock('@db/db', () => ({
  get db() {
    return database;
  }
}));
vi.mock('@main/main', () => ({ dataUpdateEvent: vi.fn(), sendMessageToRenderer: vi.fn() }));
vi.mock('@main/logger', () => ({ default: { verbose: vi.fn() } }));

const pg = new PGlite({ extensions: { citext, pg_trgm } });
const logQuery = vi.fn();
const database = drizzle(pg, { schema, logger: { logQuery } });
const now = new Date();
const folder = (dir: string, subFolders: FolderStructure[] = []): FolderStructure => ({
  path: dir,
  subFolders,
  stats: {
    lastModifiedDate: now,
    lastChangedDate: now,
    fileCreatedDate: now,
    lastParsedDate: now
  }
});

beforeAll(async () => {
  await pg.exec('CREATE EXTENSION citext; CREATE EXTENSION pg_trgm;');
  await migrate(database, { migrationsFolder: path.resolve('resources/drizzle') });
}, 20000);

afterAll(async () => {
  await pg.close();
});

test('nested imports retain parent IDs, merge existing paths and read uncommitted changes', async () => {
  const child = folder('/a/b', [folder('/a/b/c')]);
  const tree = [folder('/a', [child])];
  await database.transaction(async (trx) => {
    await saveAllFolderStructures([child], trx);
    const saved = await saveAllFolderStructures(tree, trx);
    expect(saved.addedFolders).toHaveLength(1);
    expect((await saveAllFolderStructures(tree, trx)).addedFolders).toHaveLength(0);
    logQuery.mockClear();
    expect(await getAllFolderStructures(trx)).toEqual(tree);
    expect(logQuery).toHaveBeenCalledTimes(1);
    expect((await getAllMusicFolders(trx))[0].subFolders[0].subFolders[0].path).toBe('/a/b/c');
  });
});

test('explicit folder removal preserves siblings, playlist membership and files outside the subtree', async () => {
  const { addedFolders } = await database.transaction((trx) =>
    saveAllFolderStructures(
      [folder('/music', [folder('/music/inside')]), folder('/music-live')],
      trx
    )
  );
  const tracks = await database
    .insert(schema.songs)
    .values(
      addedFolders.map((row, index) => ({
        title: 'test',
        path: path.join(row.path, 'sample.mp3'),
        duration: '20',
        folderId: row.id,
        isBlacklisted: index === 1,
        fileCreatedAt: now,
        fileModifiedAt: now
      }))
    )
    .returning();
  const ids = tracks.map((track) => track.id);
  const folderIds = addedFolders.map((row) => row.id);
  expect(await getSongsInFolders(folderIds)).toHaveLength(3);
  expect(await getSongsInFolders(folderIds, { skipBlacklistedSongs: true })).toHaveLength(2);
  const playlist = await createPlaylist('test');
  expect(await linkSongsWithPlaylist([], playlist.id)).toBe(0);
  expect(await linkSongsWithPlaylist([...ids, ids[0]], playlist.id)).toBe(3);
  expect(await linkSongsWithPlaylist(ids, playlist.id)).toBe(0);
  const [shared, unique] = await database
    .insert(schema.artworks)
    .values(['shared', 'unique'].map((path) => ({ path, width: 30, height: 30 })))
    .returning();
  await database.insert(schema.artworksSongs).values([
    { artworkId: shared.id, songId: ids[0] },
    { artworkId: shared.id, songId: ids[2] },
    { artworkId: unique.id, songId: ids[1] }
  ]);
  expect(await removeMusicFolder('/music')).toBe(true);
  expect((await database.select().from(schema.artworks)).map((row) => row.id)).toEqual([shared.id]);
  expect(await removeMusicFolder('/music')).toBe(false);
  expect((await getPlaylistById(playlist.id))?.songs.map((s) => s.songId)).toEqual([ids[2]]);
  expect((await database.select().from(schema.songs)).map((s) => s.id)).toEqual([ids[2]]);
  expect((await getAllFolderStructures()).map((f) => f.path)).toContain('/music-live');
});
