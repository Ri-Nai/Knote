import { basename } from 'path';

import { eq, inArray } from 'drizzle-orm';

import { db } from '../db';
import { musicFolders } from '../schema';

export const getAllFolders = async (trx: DB | DBTransaction = db) => {
  return trx.select().from(musicFolders);
};

export const getFolderFromPath = async (path: string, trx: DB | DBTransaction = db) => {
  const data = await trx.select().from(musicFolders).where(eq(musicFolders.path, path));

  return data.at(0);
};

type FolderRow = typeof musicFolders.$inferSelect;

// Assemble the tree from a single transaction snapshot. Children need not arrive after parents.
function folderTree<Row extends FolderRow, Node extends FolderStructure>(
  rows: Row[],
  create: (row: Row) => Node,
  parentId: number | null = null
): Node[] {
  const nodes = new Map(rows.map((row) => [row.id, create(row)]));
  const roots: Node[] = [];
  for (const row of rows) {
    const node = nodes.get(row.id)!;
    if (row.parentId === parentId) roots.push(node);
    else if (row.parentId !== null) nodes.get(row.parentId)?.subFolders.push(node);
  }
  return roots;
}

const toStructure = (row: FolderRow): FolderStructure => ({
  path: row.path,
  stats: {
    lastModifiedDate: row.lastModifiedAt ?? row.updatedAt,
    lastChangedDate: row.lastChangedAt ?? row.updatedAt,
    fileCreatedDate: row.folderCreatedAt ?? row.createdAt,
    lastParsedDate: row.lastParsedAt ?? row.updatedAt
  },
  subFolders: []
});

export const getFolderStructure = async (
  parentId: number | null = null,
  trx: DB | DBTransaction = db
) => folderTree(await getAllFolders(trx), toStructure, parentId);

export const getAllFolderStructures = (trx: DB | DBTransaction = db) =>
  getFolderStructure(null, trx);

export const saveAllFolderStructures = async (
  structures: FolderStructure[],
  trx: DBTransaction
) => {
  const addedFolders: FolderRow[] = [];
  const updatedFolders: FolderRow[] = [];
  const byPath = new Map((await getAllFolders(trx)).map((row) => [row.path, row]));
  const save = async (structure: FolderStructure, parentId: number | null) => {
    const current = byPath.get(structure.path);
    const values = {
      name: basename(structure.path),
      path: structure.path,
      lastModifiedAt: structure.stats.lastModifiedDate,
      lastChangedAt: structure.stats.lastChangedDate,
      folderCreatedAt: structure.stats.fileCreatedDate,
      lastParsedAt: structure.stats.lastParsedDate,
      parentId
    };

    // Path is unique even when a previously standalone folder is imported with its parent.
    // A second root entry must not undo the more specific parent assignment.
    if (current && parentId === null && current.parentId !== null) return;
    const [saved] = current
      ? await trx
          .update(musicFolders)
          .set(values)
          .where(eq(musicFolders.id, current.id))
          .returning()
      : await trx.insert(musicFolders).values(values).returning();
    byPath.set(saved.path, saved);
    if (current) updatedFolders.push(saved);
    else addedFolders.push(saved);

    for (const child of structure.subFolders) await save(child, saved.id);
  };
  for (const root of structures) await save(root, null);
  return { addedFolders, updatedFolders };
};

export const getAllMusicFolders = async (trx: DB | DBTransaction = db): Promise<MusicFolder[]> => {
  const rows = await trx.query.musicFolders.findMany({
    with: { songs: { columns: { id: true } } }
  });
  return folderTree(
    rows,
    (row): MusicFolder => ({
      ...toStructure(row),
      isBlacklisted: row.isBlacklisted,
      songIds: row.songs.map((song) => song.id),
      subFolders: []
    })
  );
};

export const getFoldersByIds = async (ids: number[], trx: DB | DBTransaction = db) => {
  const folders = await trx.query.musicFolders.findMany({
    where: (f) => inArray(f.id, ids)
  });

  return folders;
};

export const getFoldersByPaths = async (paths: string[], trx: DB | DBTransaction = db) => {
  const folders = await trx.query.musicFolders.findMany({
    where: (f) => inArray(f.path, paths)
  });

  return folders;
};

export const getBlacklistedFolders = async () => {
  const data = await db.query.musicFolders.findMany({
    where: (f) => eq(f.isBlacklisted, true)
  });

  return data;
};

export const getBlacklistedFolderPaths = async () => {
  const data = await db.query.musicFolders.findMany({
    columns: {
      path: true
    },
    where: (f) => eq(f.isBlacklisted, true)
  });

  return data.map((folder) => folder.path);
};

export const isFolderBlacklisted = async (folderId: number) => {
  const data = await db.query.musicFolders.findFirst({
    where: eq(musicFolders.id, folderId)
  });
  return data?.isBlacklisted ?? false;
};

export const addFoldersToBlacklist = async (folderIds: number[]) => {
  await db
    .update(musicFolders)
    .set({ isBlacklisted: true, isBlacklistedUpdatedAt: new Date() })
    .where(inArray(musicFolders.id, folderIds));
};

export const removeFoldersFromBlacklist = async (folderIds: number[]) => {
  await db
    .update(musicFolders)
    .set({ isBlacklisted: false, isBlacklistedUpdatedAt: new Date() })
    .where(inArray(musicFolders.id, folderIds));
};
