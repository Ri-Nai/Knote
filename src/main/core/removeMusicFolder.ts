import path from 'path';

import { db } from '@main/db/db';
import { detachSongArtworks } from '@main/db/queries/artworks';
import { getAllFolders } from '@main/db/queries/folders';
import { musicFolders, songs } from '@main/db/schema';
import { inArray } from 'drizzle-orm';

import { closeAbortController } from '../fs/controlAbortControllers';
import { dataUpdateEvent, sendMessageToRenderer } from '../main';

const removeMusicFolder = async (folderPath: string): Promise<boolean> => {
  const result = await db.transaction(async (trx) => {
    const folders = await getAllFolders(trx);
    if (!folders.some((folder) => folder.path === folderPath)) return undefined;

    // Older imports stored descendants as roots, so constrain by complete path components.
    const related = folders.filter((folder) => {
      const relative = path.relative(folderPath, folder.path);
      return (
        !path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + path.sep)
      );
    });
    const ids = related.map((folder) => folder.id);
    const inFolder = inArray(songs.folderId, ids);
    await detachSongArtworks(trx.select({ id: songs.id }).from(songs).where(inFolder), trx);
    const removed = await trx.delete(songs).where(inFolder);
    await trx.delete(musicFolders).where(inArray(musicFolders.id, ids));
    const removedIds = new Set(ids);
    const remainingParents = new Set(
      folders
        .filter((folder) => !removedIds.has(folder.id))
        .map((folder) => path.dirname(folder.path))
    );
    return { count: removed.affectedRows ?? 0, related, remainingParents };
  });
  if (!result) return false;

  for (const folder of result.related) {
    closeAbortController(folder.path);
    const parent = path.dirname(folder.path);
    if (!result.remainingParents.has(parent)) closeAbortController('parent:' + parent);
  }
  dataUpdateEvent('userData/musicFolder');
  if (result.count) {
    dataUpdateEvent('songs/deletedSong');
    dataUpdateEvent('playlists/deletedSong');
    dataUpdateEvent('albums');
    dataUpdateEvent('artists');
    dataUpdateEvent('genres');
  }
  sendMessageToRenderer({
    messageCode: result.count ? 'MUSIC_FOLDER_DELETED' : 'EMPTY_MUSIC_FOLDER_DELETED',
    data: { name: path.basename(folderPath), count: result.count }
  });
  return true;
};

export default removeMusicFolder;
