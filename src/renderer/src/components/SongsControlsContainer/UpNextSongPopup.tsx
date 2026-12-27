import { tryDecodeNeteaseSongId } from '@common/netease';
import { useNavigate } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
/* eslint-disable jsx-a11y/no-static-element-interactions */
import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppUpdateContext } from '../../contexts/AppUpdateContext';
import { store } from '../../store/store';
import Button from '../Button';

type Props = {
  onPopupAppears: (isVisible: boolean) => void;
  isSemiTransparent?: boolean;
  className?: string;
};

const UpNextSongPopup = (props: Props) => {
  const queue = useStore(store, (state) => state.localStorage.queue);

  const { t } = useTranslation();
  const navigate = useNavigate();

  const { onPopupAppears, isSemiTransparent = false, className } = props;
  const { registerUpNextPopupFn } = useContext(AppUpdateContext);

  const [upNextSongData, setUpNextSongData] = useState<SongData | NeteaseSongSummary>();
  const upNextSongDataCache = useRef<SongData | NeteaseSongSummary | undefined>(undefined);

  useEffect(() => {
    onPopupAppears(!!upNextSongData);
  }, [onPopupAppears, upNextSongData]);

  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showPopup = useCallback(() => {
    if (!upNextSongDataCache.current) return;
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    setUpNextSongData(upNextSongDataCache.current);
    hideTimerRef.current = setTimeout(() => {
      setUpNextSongData(undefined);
      hideTimerRef.current = null;
    }, 10000);
  }, []);

  useEffect(() => {
    registerUpNextPopupFn(showPopup);
    let lastPress = 0;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Control' || event.repeat) return;
      const now = Date.now();
      if (now - lastPress < 300) showPopup();
      lastPress = now;
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      registerUpNextPopupFn(() => undefined);
    };
  }, [registerUpNextPopupFn, showPopup]);

  const nextId = queue.position == null ? undefined : queue.songIds[queue.position + 1];
  useEffect(() => {
    let active = true;
    let interval: ReturnType<typeof setInterval> | undefined;
    upNextSongDataCache.current = undefined;
    setUpNextSongData(undefined);
    if (!nextId) return;
    const timer = setTimeout(async () => {
      try {
        const remoteId = tryDecodeNeteaseSongId(nextId);
        const next =
          remoteId === null
            ? (await window.api.audioLibraryControls.getSongInfo([nextId]))?.[0]
            : await window.api.neteaseControls.getSongSummary(remoteId);
        if (!active || !next) return;
        upNextSongDataCache.current = next;
        interval = setInterval(showPopup, 40000);
      } catch (error) {
        if (active) console.error('Unable to load next track details', error);
      }
    }, 400);
    return () => {
      active = false;
      clearTimeout(timer);
      clearInterval(interval);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [nextId, showPopup]);

  const online = (upNextSongData?.songId ?? 0) < 0;
  const showSongInfoPage = (songId: number) =>
    online
      ? navigate({ to: '/main-player/queue' })
      : navigate({ to: '/main-player/songs/$songId', params: { songId: String(songId) } });

  return upNextSongData ? (
    <div
      className={`next-song appear-from-bottom group/nextSong text-font-color-black dark:text-font-color-white relative flex max-w-full items-center rounded-full px-3 py-1 text-xs ${
        isSemiTransparent
          ? 'bg-background-color-2/75 dark:bg-dark-background-color-2/75 backdrop-blur-xs'
          : 'bg-background-color-2 dark:bg-dark-background-color-2'
      } ${className}`}
    >
      <p className="truncate">
        <span className="text-font-color-highlight dark:text-dark-font-color-highlight font-medium">
          {t('player.upNext')}
        </span>{' '}
        <button
          type="button"
          className="cursor-pointer outline-offset-1 hover:underline focus-visible:outline!"
          onClick={() => showSongInfoPage(upNextSongData.songId)}
        >
          {upNextSongData.title}
        </button>
        {upNextSongData.artists && upNextSongData.artists.length > 0 && (
          <>
            {' '}
            <span className="text-font-color-highlight dark:text-dark-font-color-highlight font-medium">
              {t('player.by')}
            </span>{' '}
            <button
              type="button"
              className="cursor-pointer outline-offset-1 hover:underline focus-visible:outline!"
              onClick={() =>
                upNextSongData?.artists![0] &&
                navigate({
                  to: online
                    ? '/main-player/netease/artists/$artistId'
                    : '/main-player/artists/$artistId',
                  params: { artistId: String(upNextSongData.artists[0].artistId) }
                })
              }
            >
              {upNextSongData.artists[0].name}
            </button>
            {upNextSongData.artists.length - 1 > 0 && (
              <span className="opacity-80"> +{upNextSongData.artists.length - 1}</span>
            )}
          </>
        )}
      </p>
      <Button
        iconName="close"
        tooltipLabel={t('player.closeUpNext')}
        className="text-font-color-highlight! dark:text-dark-font-color-highlight! m-0! hidden! border-none! py-0! pr-0! pl-1! text-base! outline-offset-1 group-hover/nextSong:flex! focus-visible:outline!"
        clickHandler={() => setUpNextSongData(undefined)}
      />
    </div>
  ) : undefined;
};

export default UpNextSongPopup;
