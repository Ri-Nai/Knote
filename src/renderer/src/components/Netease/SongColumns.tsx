import { useTranslation } from 'react-i18next';

export default function SongColumns({ numbered = false }: { numbered?: boolean }) {
  const { t } = useTranslation();
  if (window.api.properties.platform !== 'darwin') return null;
  return (
    <div className="song-columns">
      {numbered && (
        <span aria-hidden className="track-number">
          #
        </span>
      )}
      <span>{t('common.songTitle')}</span>
      <span>{t('common.artist_one')}</span>
      <span className="album-column">{t('common.album_one')}</span>
      <span>{t('common.duration')}</span>
    </div>
  );
}
