import fsSync from 'fs';
import path from 'path';

import { getAllFolders } from '@main/db/queries/folders';

import logger from '../logger';
import checkForFolderModifications from './checkForFolderModifications';
import { saveAbortController } from './controlAbortControllers';
import getParentFolderPaths from './getParentFolderPaths';

const addWatcherToParentFolder = (parentFolderPath: string) => {
  try {
    const abortController = new AbortController();
    const watcher = fsSync.watch(
      parentFolderPath,
      {
        signal: abortController.signal
      },
      (eventType, filename) => {
        if (eventType !== 'rename' || !filename) return;
        const folderPath = path.join(parentFolderPath, filename);
        if (!tracked.has(folderPath)) return;
        checkForFolderModifications(folderPath).catch((error) =>
          logger.warn('Could not reconnect music folder.', { error, folderPath })
        );
      }
    );
    logger.debug('Added watcher to a parent folder successfully.', { parentFolderPath });

    watcher.addListener('error', (error) =>
      logger.error(`Error occurred when watching a folder.`, { error, parentFolderPath })
    );
    watcher.addListener('close', () =>
      logger.debug(`Successfully closed the parent folder watcher.`, { parentFolderPath })
    );
    saveAbortController('parent:' + parentFolderPath, abortController);
  } catch (error) {
    logger.error(`Error occurred when watching a folder.`, { error, parentFolderPath });
  }
};

// Watch only immediate parents so unrelated directory trees are never traversed.
let tracked = new Set<string>();
const addWatchersToParentFolders = async () => {
  const musicFolders = await getAllFolders();
  tracked = new Set(musicFolders.map((folder) => folder.path));
  for (const parentFolderPath of getParentFolderPaths([...tracked])) {
    addWatcherToParentFolder(parentFolderPath);
  }
};

export default addWatchersToParentFolders;
