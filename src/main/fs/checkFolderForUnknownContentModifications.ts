import fs from 'fs/promises';
import path from 'path';

import { getFolderFromPath } from '@main/db/queries/folders';
import { getSongsRelativeToFolder } from '@main/db/queries/songs';

import { supportedMusicExtensions } from '../filesystem';
import { generatePalettes } from '../other/generatePalette';
import { tryToParseSong } from '../parseSong/parseSong';
import removeSongsFromLibrary from '../removeSongsFromLibrary';
import { saveAbortController } from './controlAbortControllers';

const abortController = new AbortController();
saveAbortController('checkFolderForUnknownContentModifications', abortController);

const checkFolderForUnknownModifications = async (folderPath: string) => {
  const folder = await getFolderFromPath(folderPath);
  if (!folder || folder.isBlacklisted) return;

  // A failed read is not evidence of deletion. Propagate the failure to the resync caller.
  const entries = await fs.readdir(folderPath, { withFileTypes: true });
  const files = new Set(
    entries
      .filter((entry) => !entry.isDirectory())
      .map((entry) => path.join(folderPath, entry.name))
  );

  const known = await getSongsRelativeToFolder(folder.id);
  const deleted: string[] = [];
  for (const song of known) {
    // Keep ignored songs out of both the additions and deletions.
    if (!files.delete(song.path) && !song.isBlacklisted) deleted.push(song.path);
  }

  const { signal } = abortController;
  signal.throwIfAborted();
  if (deleted.length) await removeSongsFromLibrary(deleted, signal);

  let added = false;
  for (const songPath of files) {
    if (!supportedMusicExtensions.includes(path.extname(songPath).toLowerCase())) continue;
    signal.throwIfAborted();
    await tryToParseSong(songPath, folder.id, false, false);
    added = true;
  }
  if (added) setTimeout(generatePalettes, 1500);
};

export default checkFolderForUnknownModifications;
