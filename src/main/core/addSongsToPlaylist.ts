import { getPlaylistById, linkSongsWithPlaylist } from '@main/db/queries/playlists';

import logger from '../logger';
import { dataUpdateEvent, sendMessageToRenderer } from '../main';

const addSongsToPlaylist = async (playlistId: number, songIds: number[]) => {
  logger.debug(`Requested to add songs to a playlist.`, {
    playlistId,
    songIds
  });
  const playlist = await getPlaylistById(playlistId);
  if (playlist) {
    const count = await linkSongsWithPlaylist(songIds, playlist.id);
    if (count) dataUpdateEvent('playlists/newSong');
    return sendMessageToRenderer({
      messageCode: 'ADDED_SONGS_TO_PLAYLIST',
      data: { count, name: playlist.name }
    });
  }

  const errMessage = 'Request failed because a playlist cannot be found.';
  logger.error(errMessage, {
    playlistId
  });
  throw new Error(errMessage);
};

export default addSongsToPlaylist;
