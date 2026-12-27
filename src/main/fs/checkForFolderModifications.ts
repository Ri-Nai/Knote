import { getFolderFromPath } from '@main/db/queries/folders';

import { dirExistsSync } from '../utils/dirExists';
import { addWatcherToFolder } from './addWatchersToFolders';
import checkFolderForUnknownModifications from './checkFolderForUnknownContentModifications';
import { closeAbortController } from './controlAbortControllers';

// A disappearance can be temporary (e.g. an unmounted volume). Only the explicit
// "Remove folder" action may delete the folder and its entire collection.
const checkForFolderModifications = async (folderPath: string) => {
  const folder = await getFolderFromPath(folderPath);
  if (!folder) return;
  if (!dirExistsSync(folderPath)) return closeAbortController(folderPath);

  await addWatcherToFolder(folder);
  await checkFolderForUnknownModifications(folderPath);
};

export default checkForFolderModifications;
