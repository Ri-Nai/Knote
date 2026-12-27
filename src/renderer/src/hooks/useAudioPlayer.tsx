import roundTo from '@common/roundTo';
import { useEffect } from 'react';

import AudioPlayer from '../other/player';
import { getQueue } from '../other/queueSingleton';

const LOW_RESPONSE_DURATION = 100;
const DURATION = 1000;

// Module-level singleton - initialized with queue on first hook call
let playerInstance: AudioPlayer | null = null;

/**
 * Custom hook to get the singleton AudioPlayer instance. The player instance integrates with
 * PlayerQueue for automatic song loading. Persists across component re-renders.
 *
 * @returns The AudioPlayer instance with integrated queue
 */
export function useAudioPlayer() {
  // Get the singleton queue directly (not via hook)
  const queue = getQueue();

  // Initialize player with queue on first call
  if (!playerInstance) {
    playerInstance = new AudioPlayer(queue);
  }

  useEffect(() => subscribeToPositionClock(playerInstance!), []);

  return playerInstance;
}

// App and the keyboard shortcuts hook share the singleton. A second clock
// would fan out identical position events to every mounted lyric and seek bar.
let readers = 0;
let stopClock: (() => void) | undefined;
export function subscribeToPositionClock(player: Pick<AudioPlayer, 'paused' | 'currentTime'>) {
  readers += 1;
  if (!stopClock) {
    const tick = () => {
      document.dispatchEvent(
        new CustomEvent('player/positionChange', {
          detail: roundTo(player.currentTime || 0, 2)
        })
      );
    };
    const playing = setInterval(() => {
      if (!player.paused) tick();
    }, LOW_RESPONSE_DURATION);
    const paused = setInterval(() => {
      if (player.paused) tick();
    }, DURATION);
    stopClock = () => {
      clearInterval(playing);
      clearInterval(paused);
    };
  }
  return () => {
    readers -= 1;
    if (readers === 0) {
      stopClock?.();
      stopClock = undefined;
    }
  };
}
