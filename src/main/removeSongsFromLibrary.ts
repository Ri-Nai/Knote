import path from 'path';

import { db } from './db/db';
import { unlinkSongFromAlbum } from './db/queries/albums';
import { unlinkSongFromArtist } from './db/queries/artists';
import { detachSongArtworks } from './db/queries/artworks';
import { unlinkSongFromGenre } from './db/queries/genres';
import { getSongByPath, removeSongById } from './db/queries/songs';
import logger from './logger';
import { dataUpdateEvent, sendMessageToRenderer } from './main';
import { convertToSongData } from './utils/convert';

export const removeDeletedArtistDataOfSong = async (song: SavableSongData, trx: DBTransaction) => {
  const isArtistRemoved = false;

  if (Array.isArray(song.artists) && song.artists.length > 0) {
    for (let i = 0; i < song.artists.length; i += 1) {
      const songArtist = song.artists[i];

      await unlinkSongFromArtist(Number(songArtist.artistId), Number(song.songId), trx);

      // TODO: Check if the artist has any songs left, if not remove the artist from the artists data.
    }
  }
  return { isArtistRemoved };
};

export const removeDeletedAlbumDataOfSong = async (song: SavableSongData, trx: DBTransaction) => {
  const isAlbumRemoved = false;

  const albumId = song.album?.albumId;
  if (albumId == null) return { isAlbumRemoved };

  await unlinkSongFromAlbum(Number(albumId), Number(song.songId), trx);

  // TODO: Check if the album has any songs left, if not remove the album from the albums data.

  return { isAlbumRemoved };
};

export const removeDeletedGenreDataOfSong = async (song: SavableSongData, trx: DBTransaction) => {
  const isGenreRemoved = false;
  if (Array.isArray(song.genres) && song.genres.length > 0) {
    for (let i = 0; i < song.genres.length; i += 1) {
      const songGenre = song.genres[i];

      await unlinkSongFromGenre(Number(songGenre.genreId), Number(song.songId), trx);
    }
  }
  return { isGenreRemoved };
};

export const removeDeletedArtworkDataOfSong = async (song: SavableSongData, trx: DBTransaction) => {
  await detachSongArtworks([Number(song.songId)], trx);
};

const removeSong = async (song: SavableSongData) => {
  await db.transaction(async (trx) => {
    // Junction tables cascade on song deletion. Keep shared artwork intact.
    await removeDeletedArtworkDataOfSong(song, trx);

    await removeSongById(Number(song.songId), trx);
  });

  logger.debug(`'${path.basename(song.path)}' song removed from the library.`);
  return { song };
};

const removeSongsFromLibrary = async (
  songPaths: string[],
  abortSignal: AbortSignal
): PromiseFunctionReturn => {
  for (let i = 0; i < songPaths.length; i += 1) {
    const songPath = songPaths[i];

    if (abortSignal?.aborted) {
      logger.warn('Removing songs in the music folder aborted by an abortController signal.', {
        reason: abortSignal?.reason
      });
      return { success: false, message: 'Song removal cancelled.' };
    }

    const song = await getSongByPath(songPath);
    if (song == null) continue;

    const songData = convertToSongData(song);

    const data = await removeSong(songData);
    if (!data) {
      return {
        success: false,
        message: `Error occurred when trying to remove the song '${path.basename(song.path)}' from the library.`
      };
    }

    sendMessageToRenderer({
      messageCode: 'SONG_REMOVE_PROCESS_UPDATE',
      data: { total: songPaths.length, value: i + 1 }
    });
  }

  dataUpdateEvent('songs/deletedSong');
  dataUpdateEvent('artists/deletedArtist');
  dataUpdateEvent('albums/deletedAlbum');
  dataUpdateEvent('genres/deletedGenre');
  dataUpdateEvent('playlists/deletedSong');

  return {
    success: true,
    message: `${songPaths.length} songs removed and updated artists, albums, playlists and genres related to them.`
  };
};

export default removeSongsFromLibrary;
