import { store } from '@renderer/store/store';
import { useNavigate } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent } from 'react';
import { useCallback } from 'react';

import ErrorBoundary from '../ErrorBoundary';
import CurrentlyPlayingSongInfoContainer from './CurrentlyPlayingSongInfoContainer';
import OtherSongControlsContainer from './OtherSongControlsContainer';
import SongControlsAndSeekbarContainer from './SongControlsAndSeekbarContainer';

const SongControlsContainer = () => {
  const bodyBackgroundImage = useStore(store, (state) => state.bodyBackgroundImage);
  const navigate = useNavigate();

  // On macOS the artwork, title and expand control are the explicit entry points.
  const mac = window.api.properties.platform === 'darwin';
  const openFullScreenPlayer = useCallback(
    (e: MouseEvent<HTMLElement> | ReactKeyboardEvent<HTMLElement>) => {
      if ('key' in e && (e.target !== e.currentTarget || !['Enter', ' '].includes(e.key))) return;
      if ('button' in e && e.button !== 0) return;
      navigate({ to: '/fullscreen-player' });
    },
    [navigate]
  );

  return (
    <footer
      className={`song-controls-container text-font-color-black dark:text-font-color-white relative bottom-0 z-20 grid h-[6rem] w-full cursor-pointer grid-cols-[minmax(0,1fr)_clamp(20rem,40%,40rem)_minmax(0,1fr)] justify-between gap-4 overflow-hidden border-t border-black/10 px-3 sm:gap-2 dark:border-white/10 ${
        bodyBackgroundImage
          ? 'bg-background-color-1/70 dark:bg-dark-background-color-1/70 backdrop-blur-md'
          : 'bg-background-color-1 dark:bg-dark-background-color-1'
      }`}
      onClick={mac ? undefined : openFullScreenPlayer}
      onKeyDown={mac ? undefined : openFullScreenPlayer}
    >
      <ErrorBoundary>
        <>
          <CurrentlyPlayingSongInfoContainer />
          <SongControlsAndSeekbarContainer />
          <OtherSongControlsContainer />
        </>
      </ErrorBoundary>
    </footer>
  );
};

SongControlsContainer.displayName = 'SongControlsContainer';
export default SongControlsContainer;
