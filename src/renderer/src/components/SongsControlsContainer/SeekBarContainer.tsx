import { store } from '@renderer/store/store';
import { useStore } from '@tanstack/react-store';
import { useState } from 'react';

import calculateTime from '../../utils/calculateTime';
import SeekBarSlider from '../SeekBarSlider';

const SeekBarContainer = () => {
  const currentSongData = useStore(store, (state) => state.currentSongData);
  const preferences = useStore(store, (state) => state.localStorage.preferences);

  const [songPos, setSongPos] = useState(0);

  const currentSongPosition = calculateTime(songPos);
  const songDuration = preferences?.showSongRemainingTime
    ? currentSongData.duration - Math.floor(songPos) >= 0
      ? calculateTime(currentSongData.duration - Math.floor(songPos))
      : calculateTime(0)
    : calculateTime(currentSongData.duration);

  return (
    <div className="seekbar-and-song-durations-container flex h-1/3 w-full max-w-xl flex-row items-center justify-between text-sm">
      <div className="current-song-duration w-16 text-center tabular-nums opacity-70">
        {currentSongPosition.minutes}:{currentSongPosition.seconds}
      </div>
      <div className="seek-bar relative flex h-fit w-4/5 items-center rounded-md">
        <SeekBarSlider
          id="seek-bar-slider"
          name="seek-bar-slider"
          onSeek={(currentPosition) => setSongPos(currentPosition)}
        />
      </div>
      <div className="full-song-duration w-16 text-center text-sm tabular-nums opacity-70">
        {preferences?.showSongRemainingTime ? '-' : ''}
        {songDuration.minutes}:{songDuration.seconds}
      </div>
    </div>
  );
};

export default SeekBarContainer;
