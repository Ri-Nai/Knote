import { getAllFolders } from '@main/db/queries/folders';

import checkFolderForUnknownModifications from '../fs/checkFolderForUnknownContentModifications';
import logger from '../logger';

const scan = async () => {
  let success = true;
  const folders = await getAllFolders();
  for (const folder of folders) {
    if (folder.isBlacklisted) continue;
    try {
      await checkFolderForUnknownModifications(folder.path);
    } catch (error) {
      success = false;
      logger.warn('Could not rescan music folder.', { error, path: folder.path });
    }
  }
  return success;
};

// Startup and repeated manual resyncs share the same reconciliation.
let pending: Promise<boolean> | undefined;
const checkForNewSongs = () => {
  pending ??= scan()
    .catch((error) => {
      logger.error('Could not load music folders.', { error });
      return false;
    })
    .finally(() => {
      pending = undefined;
    });
  return pending;
};

export default checkForNewSongs;
