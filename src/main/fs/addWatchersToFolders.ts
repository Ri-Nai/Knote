import fsSync, { type WatchEventType } from 'fs';
import path from 'path';

import { getAllFolderStructures } from '@main/db/queries/folders';

import { supportedMusicExtensions } from '../filesystem';
import logger from '../logger';
import { dirExistsSync } from '../utils/dirExists';
import checkFolderForContentModifications from './checkFolderForContentModifications';
import { saveAbortController } from './controlAbortControllers';

const folderWatcherFunction = async (
  eventType: WatchEventType,
  filename: string | null | undefined,
  folder: Pick<MusicFolderData, 'path'>,
  abortSignal: AbortSignal
) => {
  if (filename) {
    if (eventType === 'rename') {
      const doesFilenameHasSongExtension = supportedMusicExtensions.includes(
        path.extname(filename).toLowerCase()
      );

      if (doesFilenameHasSongExtension) {
        // possible new song addition
        await checkFolderForContentModifications(folder.path, filename, abortSignal);
      }
    }
  } else {
    logger.error(
      'Failed to read newly added songs because file watcher function sent undefined as filename.',
      { folderPath: folder.path, eventType, filename }
    );
  }
};

export const addWatcherToFolder = async (folder: Pick<MusicFolderData, 'path'>) => {
  try {
    const abortController = new AbortController();
    const watcher = fsSync.watch(
      folder.path,
      {
        signal: abortController.signal
      },
      (eventType, filename) =>
        folderWatcherFunction(eventType, filename, folder, abortController.signal).catch((error) =>
          logger.error('Failed to process music folder event.', { error, folderPath: folder.path })
        )
    );

    logger.debug('Added watcher to a folder successfully.', { folderPath: folder.path });

    watcher.addListener('error', (error) =>
      logger.warn(`Error occurred when watching a folder.`, { error, folderPath: folder.path })
    );
    watcher.addListener('close', () =>
      logger.debug(`successfully closed the watcher.`, { folderPath: folder.path })
    );
    saveAbortController(folder.path, abortController);
  } catch (error) {
    logger.error(`Error occurred when watching a folder.`, { error, folderPath: folder.path });
  }
};

const addWatchersToFolders = async (folders?: FolderStructure[]) => {
  const musicFolders = folders ?? (await getAllFolderStructures());

  if (folders === undefined)
    logger.debug(`${musicFolders.length} music folders found in user data.`);

  for (const musicFolder of musicFolders) {
    try {
      const doesFolderExist = dirExistsSync(musicFolder.path);

      // Offline volumes remain registered. Startup reconciliation runs in checkForNewSongs.
      if (doesFolderExist) await addWatcherToFolder(musicFolder);

      if (musicFolder.subFolders.length > 0) await addWatchersToFolders(musicFolder.subFolders);
    } catch (error) {
      logger.error(`Failed to add a watcher to a folder.`, {
        error,
        folderPath: musicFolder.path
      });
    }
  }
  return;
};

export default addWatchersToFolders;
