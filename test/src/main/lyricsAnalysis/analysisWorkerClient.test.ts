import { EventEmitter } from 'node:events';

import { expect, test, vi } from 'vitest';

const child = Object.assign(new EventEmitter(), { postMessage: vi.fn() });
vi.mock('electron', () => ({ utilityProcess: { fork: () => child } }));
vi.mock('../../../../src/main/lyricsAnalysis/worker?modulePath', () => ({
  default: 'test-worker'
}));
vi.mock('../../../../src/main/logger', () => ({ default: { warn: vi.fn() } }));

const client = await import('../../../../src/main/lyricsAnalysis/analysisWorkerClient');
const config = { baseURL: 'https://example.invalid/v1', modelId: 'test', apiKey: 'dummy' };

test('a worker exit settles every pending connection test', async () => {
  const pending = [
    client.testLyricsAnalysisProviderInWorker(config),
    client.testLyricsAnalysisProviderInWorker(config)
  ];
  child.emit('exit', 1);
  const results = await Promise.all(pending);
  for (const result of results) expect(result).toMatchObject({ ok: false, errorCode: 'unknown' });
});

test('dispatch failure never leaves a phantom analysis request', async () => {
  child.postMessage.mockImplementationOnce(() => {
    throw new Error('Worker offline');
  });
  await expect(
    client.analyzeLyricsInWorker({
      config,
      songTitle: 'Test',
      songArtists: [],
      uiLanguage: 'en',
      lines: [{ lineId: 'line-0', text: 'test' }],
      onLine: vi.fn()
    })
  ).rejects.toThrow('Worker offline');
  expect(client.inFlightAnalysisRequestIds().size).toBe(0);
});
