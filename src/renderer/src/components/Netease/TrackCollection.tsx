import { useLocation } from '@tanstack/react-router';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import Img from '../Img';
import VirtualizedList from '../VirtualizedList';
import NeteaseSongRow from './NeteaseSongRow';
import SongColumns from './SongColumns';

type Props = {
  kind: 'playlist' | 'album' | 'artist';
  title: string;
  cover: string;
  fallback: string;
  byline?: ReactNode;
  description?: string;
  duration: string;
  songs: NeteaseSongSummary[];
  offset: number;
  playAll: () => void;
  shuffle: () => void;
  enqueue: () => void;
  play: (songId: number) => void;
};

const rowHeight = 60;
// Keep the filter and exact pixel position per history entry, without adding a route change on scroll.
const positions = new Map<string, { filter: string; scrollTop: number }>();
export default function TrackCollection(props: Props) {
  const key = useLocation({ select: (location) => location.state.__TSR_key ?? location.href });
  return <CollectionPage key={key} {...props} entry={key} />;
}

function CollectionPage({
  kind,
  title,
  cover,
  fallback,
  byline,
  description,
  duration,
  songs,
  offset,
  playAll,
  shuffle,
  enqueue,
  play,
  entry
}: Props & { entry: string }) {
  const { t } = useTranslation();
  const [filter, setFilter] = useState(() => positions.get(entry)?.filter ?? '');
  const initial = useRef(positions.get(entry)?.scrollTop ?? offset * rowHeight);
  const query = filter.normalize('NFKC').trim().toLowerCase();
  const rows = useMemo(
    () =>
      query
        ? songs.filter((song) =>
            [song.title, song.album?.name, ...song.artists.map((a) => a.name)].some((value) =>
              value?.normalize('NFKC').toLowerCase().includes(query)
            )
          )
        : songs,
    [songs, query]
  );
  const label = {
    playlist: t('common.playlist_one'),
    artist: t('common.artist_one'),
    album: t('common.album_one')
  }[kind];
  function remember(scrollTop: number, text = filter) {
    if (positions.size >= 30 && !positions.has(entry))
      positions.delete(positions.keys().next().value!);
    positions.set(entry, { filter: text, scrollTop });
  }
  function update(value: string) {
    initial.current = 0;
    remember(0, value);
    setFilter(value);
  }
  return (
    <section
      className="track-collection"
      data-kind={kind}
      onScrollCapture={(e) => {
        // Virtuoso's range includes off-screen items preloaded above the viewport.
        const target = e.target;
        if (target instanceof HTMLElement && target.hasAttribute('data-virtuoso-scroller'))
          remember(target.scrollTop);
      }}
    >
      <header className="collection-header">
        <Img src={cover} fallbackSrc={fallback} className="collection-art" loading="eager" alt="" />
        <div className="collection-copy">
          <div className="collection-kind">
            {label}
            {byline && <> · {byline}</>}
          </div>
          <h1 title={title}>{title}</h1>
          <div className="collection-stats">
            {t('common.songWithCount', { count: songs.length })}
            {songs.length > 0 && <> · {duration}</>}
          </div>
          {description && <p title={description}>{description}</p>}
          <div className="collection-actions">
            <button type="button" disabled={!songs.length} onClick={playAll}>
              <span aria-hidden className="material-icons-round">
                play_arrow
              </span>
              {t('common.playAll')}
            </button>
            <button
              type="button"
              disabled={!songs.length}
              onClick={shuffle}
              aria-label={t('common.shuffleAndPlay')}
              title={t('common.shuffleAndPlay')}
            >
              <span aria-hidden className="material-icons-round">
                shuffle
              </span>
              <span className="shuffle-label">{t('common.shuffleAndPlay')}</span>
            </button>
            <button
              type="button"
              disabled={!songs.length}
              onClick={enqueue}
              aria-label={t('common.addToQueue')}
              title={t('common.addToQueue')}
            >
              <span aria-hidden className="material-icons-round-outlined">
                playlist_add
              </span>
            </button>
          </div>
        </div>
        <label className="collection-find">
          <span className="material-icons-round-outlined" aria-hidden>
            search
          </span>
          <input
            type="search"
            value={filter}
            placeholder={t('common.findInList')}
            aria-label={t('common.findInList')}
            onChange={(e) => update(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Escape' && !e.nativeEvent.isComposing) {
                e.preventDefault();
                update('');
                e.currentTarget.blur();
              }
            }}
          />
          {query && <small aria-live="polite">{rows.length}</small>}
        </label>
      </header>
      <SongColumns numbered />
      {rows.length ? (
        <VirtualizedList
          key={filter}
          data={rows}
          fixedItemHeight={rowHeight}
          scrollTopOffset={{
            index: Math.min(Math.floor(initial.current / rowHeight), rows.length - 1),
            offset: initial.current % rowHeight
          }}
          itemContent={(index, song) => (
            <NeteaseSongRow key={song.songId} index={index} summary={song} onPlayClick={play} />
          )}
        />
      ) : (
        <div className="collection-empty">
          {query ? t('common.noFilterMatches') : t('playlist.empty')}
        </div>
      )}
    </section>
  );
}
