import { restoreStorage } from '@renderer/utils/restoreStorage';
import { describe, expect, test } from 'vitest';

const defaults = {
  preferences: { defaultPageOnStartUp: 'Home' },
  queue: { songIds: [], position: 0 }
} as unknown as LocalStorage;

describe('restoreStorage', () => {
  test('retains the startup page and valid repeated and online queue items', () => {
    const result = restoreStorage(defaults, {
      preferences: { defaultPageOnStartUp: 'Songs' },
      queue: { songIds: [5, 5, -3], position: 1 }
    });
    expect(result.preferences.defaultPageOnStartUp).toBe('Songs');
    expect(result.queue).toEqual({ songIds: [5, 5, -3], position: 1 });
  });

  test('repairs invalid nested shapes without losing the other settings', () => {
    expect(restoreStorage(defaults, { preferences: 'broken', queue: { songIds: {} } })).toEqual(
      defaults
    );
    const result = restoreStorage(defaults, {
      queue: { songIds: [9, '3', null, 0], position: 9, queueBeforeShuffle: [0, 1, 2, 3] }
    });
    expect(result.queue).toEqual({ songIds: [9], position: 0 });
    expect(() => restoreStorage(defaults, null)).toThrow();
  });
});
