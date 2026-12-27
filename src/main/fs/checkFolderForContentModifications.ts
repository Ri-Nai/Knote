import fs from 'fs/promises';
import path from 'path';

import { getFolderFromPath } from '@main/db/queries/folders';
import { isSongWithPathAvailable } from '@main/db/queries/songs';

import { supportedMusicExtensions } from '../filesystem';
import logger from '../logger';
import { sendMessageToRenderer } from '../main';
import { tryToParseSong } from '../parseSong/parseSong';
import removeSongsFromLibrary from '../removeSongsFromLibrary';

const getFolderDirs = async (folderPath: string) => {
  try {
    const dirs = await fs.readdir(folderPath, { withFileTypes: true });
    const supportedDirs = dirs.filter(
      (dir) =>
        !dir.isDirectory() &&
        supportedMusicExtensions.includes(path.extname(dir.name).toLowerCase())
    );
    return supportedDirs;
  } catch (error) {
    logger.error(`Failed to read directory.`, { error, folderPath });
    return undefined;
  }
};

const tryToRemoveSongFromLibrary = async (
  folderPath: string,
  filename: string,
  abortSignal: AbortSignal
) => {
  try {
    const fullPath = path.normalize(path.join(folderPath, filename));
    const removed = await removeSongsFromLibrary([fullPath], abortSignal);
    if (!removed?.success) return;
    sendMessageToRenderer({
      messageCode: 'SONG_DELETED',
      data: { name: filename }
    });
  } catch (error) {
    logger.error(`Failed to remove a song.`, { error, folderPath, filename });
  }
};

const checkFolderForContentModifications = async (
  folderPath: string,
  filename: string,
  abortSignal: AbortSignal
) => {
  logger.debug('Started checking folder for modifications.');

  const folder = await getFolderFromPath(folderPath);
  if (abortSignal.aborted || !folder || folder.isBlacklisted) return;
  const dirs = await getFolderDirs(folderPath);
  const isSongExtensionSupported = supportedMusicExtensions.includes(
    path.extname(filename).toLowerCase()
  );

  if (Array.isArray(dirs)) {
    const songPath = path.normalize(path.join(folderPath, filename));
    // checks whether the songs is newly added or deleted.
    const isNewlyAddedSong = dirs.some((dir) => dir.name === filename) && isSongExtensionSupported;
    const exists = await isSongWithPathAvailable(songPath);
    if (abortSignal.aborted) return;

    if (isNewlyAddedSong)
      return exists ? undefined : tryToParseSong(songPath, folder.id, false, true);
    if (exists) return tryToRemoveSongFromLibrary(folderPath, filename, abortSignal);
  }
  return undefined;
};

export default checkFolderForContentModifications;
