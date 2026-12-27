import MainContainer from '@renderer/components/MainContainer';
import NeteaseSongRow from '@renderer/components/Netease/NeteaseSongRow';
import QueryStatus from '@renderer/components/Netease/QueryStatus';
import SongColumns from '@renderer/components/Netease/SongColumns';
import TitleContainer from '@renderer/components/TitleContainer';
import VirtualizedList from '@renderer/components/VirtualizedList';
import { neteaseQuery } from '@renderer/queries/netease';
import { baseInfoPageSearchParamsSchema } from '@renderer/utils/zod/baseInfoPageSearchParamsSchema';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

export const Route = createFileRoute('/main-player/netease/toplists/')({
  validateSearch: baseInfoPageSearchParamsSchema.extend({
    toplistId: z.string().optional()
  }),
  component: NeteaseToplistsPage
});

/** The NetEase toplists ("leaderboard" sidebar entry): grid of lists, one list expanded inline. */
function NeteaseToplistsPage() {
  const { toplistId } = Route.useSearch({ select: (s) => ({ toplistId: s.toplistId }) });
  const navigate = useNavigate({ from: Route.fullPath });

  const { t } = useTranslation();

  const charts = useQuery(neteaseQuery.toplists);
  const toplists = charts.data ?? [];
  const mac = window.api.properties.platform === 'darwin';

  const selectedToplist =
    toplists.find((item) => item.playlistId === toplistId)?.playlistId ?? toplists[0]?.playlistId;

  const {
    data: selected,
    isFetching,
    isError,
    refetch
  } = useQuery({
    ...neteaseQuery.playlistDetail(selectedToplist ?? '0'),
    enabled: !!selectedToplist,
    staleTime: 5 * 60_000
  });

  const featured = mac ? toplists.slice(0, 4) : toplists;
  const others = toplists.slice(featured.length);
  const chooseChart = (id: string) => navigate({ search: (prev) => ({ ...prev, toplistId: id }) });
  return (
    <MainContainer className="netease-toplists-container appear-from-bottom h-full! pl-8!">
      <TitleContainer title={t('netease.toplists')} className="pr-4" />

      <div className="toplists-container mb-8 flex flex-wrap gap-2 pr-8">
        <div className={mac ? 'chart-segments' : 'contents'}>
          {featured.map((toplist) => (
            <button
              type="button"
              key={toplist.playlistId}
              className={`toplist-chip flex cursor-pointer items-center rounded-3xl px-4 py-2 text-sm transition-[background] ${
                mac
                  ? ''
                  : toplist.playlistId === selectedToplist
                    ? 'bg-background-color-3 text-font-color-black dark:bg-dark-background-color-3 dark:text-font-color-black!'
                    : 'bg-background-color-2 text-font-color-black hover:bg-background-color-3 dark:bg-dark-background-color-2 dark:text-font-color-white dark:hover:bg-dark-background-color-3'
              }`}
              aria-pressed={toplist.playlistId === selectedToplist}
              onClick={() => chooseChart(toplist.playlistId)}
            >
              {toplist.name}
            </button>
          ))}
        </div>
        {others.length > 0 && (
          <select
            aria-label={t('common.chartPicker')}
            value={
              others.some((chart) => chart.playlistId === selectedToplist) ? selectedToplist : ''
            }
            onChange={(e) => chooseChart(e.target.value)}
          >
            <option value="" disabled>
              {t('common.moreCharts')}
            </option>
            {others.map((chart) => (
              <option key={chart.playlistId} value={chart.playlistId}>
                {chart.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {selected && (
        <>
          <div className="toplist-title-container text-font-color-black dark:text-font-color-white mb-4 ml-2 flex items-center gap-4 text-2xl">
            <img
              src={selected.playlist.coverImgUrl}
              alt={selected.playlist.name}
              className="h-16 w-16 rounded-lg object-cover"
              loading="lazy"
            />
            <div className="min-w-0">
              <div className="truncate font-medium">{selected.playlist.name}</div>
              <div className="text-sm opacity-60">
                {t('common.songWithCount', { count: selected.songs.length })}
              </div>
            </div>
          </div>
          <SongColumns />
          <VirtualizedList
            key={selectedToplist}
            data={selected.songs}
            fixedItemHeight={60}
            itemContent={(index, song) => (
              <NeteaseSongRow
                className="chart-track"
                key={song.songId}
                index={index}
                summary={song}
              />
            )}
          />
        </>
      )}

      {!selected && (
        <QueryStatus
          failed={
            !(isFetching || charts.isFetching) && (charts.isError || isError || !toplists.length)
          }
          retry={() => void (toplists.length ? refetch() : charts.refetch())}
        />
      )}
    </MainContainer>
  );
}
