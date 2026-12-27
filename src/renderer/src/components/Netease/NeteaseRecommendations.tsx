import { useNavigate } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import Button from '../Button';
import SecondaryContainer from '../SecondaryContainer';
import NeteasePlaylistCard from './NeteasePlaylistCard';
import NeteaseSongCard from './NeteaseSongCard';

type Props = {
  recommendations: NeteaseSongSummary[];
  personalizedPlaylists: NeteasePlaylistSummary[];
  noOfVisibleSongCards: number;
};

/**
 * The NetEase section of the home page: the daily-recommended songs as a card row and the
 * personalized playlists as a tile row. Sections render only when their data is present (the
 * recommendations require a logged-in NetEase account; the personalized list works anonymously).
 */
const NeteaseRecommendations = (props: Props) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const { recommendations, personalizedPlaylists, noOfVisibleSongCards = 6 } = props;

  const mac = window.api.properties.platform === 'darwin';
  const [expanded, setExpanded] = useState(false);
  const [morePlaylists, setMorePlaylists] = useState(false);
  const visibleRecommendations = useMemo(
    () => (expanded ? recommendations : recommendations.slice(0, noOfVisibleSongCards)),
    [recommendations, noOfVisibleSongCards, expanded]
  );

  const gridTemplateColumns = `repeat(${Math.max(1, noOfVisibleSongCards)}, minmax(0, 1fr))`;
  const visiblePersonalizedPlaylists = useMemo(
    () =>
      morePlaylists ? personalizedPlaylists : personalizedPlaylists.slice(0, noOfVisibleSongCards),
    [personalizedPlaylists, noOfVisibleSongCards, morePlaylists]
  );

  if (recommendations.length === 0 && personalizedPlaylists.length === 0) return null;

  return (
    <>
      {visibleRecommendations.length > 0 && (
        <SecondaryContainer className="netease-recommendations-container appear-from-bottom flex h-fit max-h-full flex-col pb-8 pl-8">
          <div className="title-container text-font-color-highlight dark:text-dark-font-color-highlight mt-1 mb-4 flex items-center justify-between text-2xl font-medium">
            {t('homePage.neteaseDailyRecommendations')}
            {(!mac || recommendations.length > noOfVisibleSongCards) && (
              <Button
                label={t(expanded ? 'common.showFewer' : 'common.showAll')}
                tooltipLabel={mac ? undefined : t('homePage.openNeteaseSearch')}
                iconName="apps"
                className="show-all-btn mr-5 border text-sm font-normal"
                clickHandler={() =>
                  mac ? setExpanded(!expanded) : navigate({ to: '/main-player/netease/search' })
                }
              />
            )}
          </div>
          <div className="songs-container grid gap-5 pr-5" style={{ gridTemplateColumns }}>
            {visibleRecommendations.map((song) => (
              <NeteaseSongCard key={song.songId} summary={song} />
            ))}
          </div>
        </SecondaryContainer>
      )}

      {visiblePersonalizedPlaylists.length > 0 && (
        <SecondaryContainer className="netease-personalized-playlists-container appear-from-bottom flex h-fit max-h-full flex-col pb-8 pl-8">
          <div className="title-container text-font-color-highlight dark:text-dark-font-color-highlight mt-1 mb-4 flex items-center justify-between text-2xl font-medium">
            {t('homePage.neteasePersonalizedPlaylists')}
            {mac && personalizedPlaylists.length > noOfVisibleSongCards && (
              <Button
                className="show-all-btn"
                label={t(morePlaylists ? 'common.showFewer' : 'common.showAll')}
                clickHandler={() => setMorePlaylists(!morePlaylists)}
              />
            )}
          </div>
          <div className="playlists-container grid gap-5 pr-5" style={{ gridTemplateColumns }}>
            {visiblePersonalizedPlaylists.map((playlist) => (
              <NeteasePlaylistCard
                key={playlist.playlistId}
                playlist={playlist}
                className="m-0! w-full! min-w-0 justify-start! p-0!"
              />
            ))}
          </div>
        </SecondaryContainer>
      )}
    </>
  );
};

NeteaseRecommendations.displayName = 'NeteaseRecommendations';
export default NeteaseRecommendations;
