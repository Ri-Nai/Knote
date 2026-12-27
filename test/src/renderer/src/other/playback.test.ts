import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { subscribeToPositionClock } from '../../../../../src/renderer/src/hooks/useAudioPlayer';
import AudioPlayer from '../../../../../src/renderer/src/other/player';
import PlayerQueue from '../../../../../src/renderer/src/other/playerQueue';

const { dispatch, getSong } = vi.hoisted(() => ({
  dispatch: vi.fn(),
  getSong: vi.fn()
}));
vi.mock('@renderer/store/store', () => ({
  dispatch,
  store: {
    state: { player: { volume: { value: 50, isMuted: false }, playbackRate: 1 } },
    subscribe: () => ({ unsubscribe: vi.fn() })
  }
}));
vi.mock('@renderer/other/queueSingleton', () => ({ getQueue: vi.fn() }));
vi.mock('@renderer/other/equalizerData', () => ({ equalizerBandHertzData: {} }));
vi.mock('@renderer/other/neteasePlayback', () => ({
  buildNeteasePlayerSongData: getSong,
  isNeteasePlaybackBlockedError: () => false,
  notifyNeteaseBlock: vi.fn()
}));

class AudioStub extends EventTarget {
  play = vi.fn(async () => {
    this.paused = false;
  });
  pause = vi.fn(() => {
    this.paused = true;
  });
  load = vi.fn();
  paused = true;
  volume = 1;
  currentTime = 0;
  duration = 100;
  readyState = 0;
}

class ContextStub {
  currentTime = 0;
  createMediaElementSource = vi.fn();
  createGain = () => ({
    connect: vi.fn(),
    gain: {
      value: 1,
      cancelScheduledValues: vi.fn(),
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn()
    }
  });
}

const song = (songId: number) => ({
  songId,
  path: 'knote://local/music%23%3F%25.wav?source=' + songId
});
describe('player loading and transport', () => {
  let player: AudioPlayer;
  beforeEach(() => {
    vi.useFakeTimers();
    dispatch.mockReset();
    getSong.mockReset().mockImplementation(async (id: number) => song(id));
    vi.stubGlobal('Audio', AudioStub);
    vi.stubGlobal('window', {
      AudioContext: ContextStub,
      api: { audioLibraryControls: { getSong } }
    });
    player = new AudioPlayer(new PlayerQueue([1, 2, 3, 4]));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  test('old responses cannot replace a newer selection; next starts at that selection', async () => {
    const older = Promise.withResolvers<ReturnType<typeof song>>();
    getSong.mockReturnValueOnce(older.promise);
    const stale = player.playSongById(1);
    await player.playSongById(3);
    older.resolve(song(1));
    await stale;
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(player.audio.src).toContain('music%23%3F%25.wav?source=3&ts=');
    await player.skipForward();
    expect(getSong).toHaveBeenLastCalledWith(4);
    expect(player.currentSongId).toBe(4);
  });

  test('stale skip failures cannot advance beyond a newer manual selection', async () => {
    const older = Promise.withResolvers<ReturnType<typeof song>>();
    getSong.mockReturnValueOnce(older.promise);
    await player.skipForward();
    await player.playSongById(3);
    older.reject(new Error('unavailable'));
    await vi.runAllTimersAsync();
    expect(getSong).toHaveBeenCalledTimes(2);
    expect(player.currentSongId).toBe(3);
  });

  test('a previous canplay cannot autoplay the next paused source or hijack resume', async () => {
    await player.playSongById(1);
    await player.playSongById(2, { autoPlay: false, resumeAt: 38 });
    player.audio.dispatchEvent(new Event('loadedmetadata'));
    player.audio.dispatchEvent(new Event('canplay'));
    expect(player.audio.play).not.toHaveBeenCalled();
    expect(player.currentTime).toBe(38);
  });

  test('canceling a pending fade prevents it pausing newly started audio, including at zero volume', async () => {
    player.volume = 0;
    const pause = player.pause();
    const play = player.play();
    await vi.advanceTimersByTimeAsync(300);
    await Promise.all([pause, play]);
    expect(player.audio.pause).not.toHaveBeenCalled();
    expect(player.paused).toBe(false);
  });

  test('shuffle and restore preserve playback even with duplicates', async () => {
    const ids = [2, 3, 2, 8];
    player.queue.replaceQueue(ids, 2);
    await player.playSongById(2);
    player.queue.shuffle();
    expect(new Set(player.queue.queueBeforeShuffle).size).toBe(ids.length);
    player.queue.restoreFromShuffle(2);
    expect(player.queue.songIds).toEqual(ids);
    expect(player.queue.position).toBe(2);
    expect(getSong).toHaveBeenCalledTimes(1);
  });

  test('invalid historical mappings do not drop tracks during restoration', () => {
    const queue = new PlayerQueue([2, 3, 2], 0, [1, 1, 0]);
    expect(queue.restoreFromShuffle(2)).toBe(false);
    expect(queue.songIds).toEqual([2, 3, 2]);
  });

  test('two independent consumers share one clock and release its timers', () => {
    const dispatchEvent = vi.fn();
    vi.stubGlobal('document', { dispatchEvent });
    const transport = { paused: false, currentTime: 3 };
    const first = subscribeToPositionClock(transport);
    const second = subscribeToPositionClock(transport);
    vi.advanceTimersByTime(1000);
    expect(dispatchEvent).toHaveBeenCalledTimes(10);
    first();
    transport.paused = true;
    vi.advanceTimersByTime(1000);
    expect(dispatchEvent).toHaveBeenCalledTimes(11);
    second();
    expect(vi.getTimerCount()).toBe(0);
  });
});
