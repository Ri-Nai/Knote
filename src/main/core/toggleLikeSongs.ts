import { db } from '@main/db/db';
import { getSongFavoriteStatuses, updateSongFavoriteStatuses } from '@main/db/queries/songs';

import { dataUpdateEvent } from '../main';

const toggleLikeSongs = async (songIds: number[], isLikeSong?: boolean) => {
  const result: ToggleLikeSongReturnValue = { likes: [], dislikes: [] };
  if (!songIds.length) return result;
  await db.transaction(async (trx) => {
    const songs = await getSongFavoriteStatuses([...new Set(songIds)], trx);
    for (const song of songs) {
      const target = isLikeSong ?? !song.isFavorite;
      if (target !== song.isFavorite) (target ? result.likes : result.dislikes).push(song.id);
    }
    if (result.likes.length) await updateSongFavoriteStatuses(result.likes, true, trx);
    if (result.dislikes.length) await updateSongFavoriteStatuses(result.dislikes, false, trx);
  });
  const updated = [...result.likes, ...result.dislikes];
  if (updated.length) dataUpdateEvent('songs/likes', updated);
  return result;
};

export default toggleLikeSongs;
