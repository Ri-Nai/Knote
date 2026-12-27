import { beforeEach, expect, test, vi } from 'vitest';

const handlers = new Map<string, (...args: unknown[]) => Promise<unknown>>();
const testProvider = vi.fn(async () => ({ ok: true, latencyMs: 1 }));
vi.mock('electron', () => ({
  ipcMain: {
    handle: (name: string, handler: (...args: unknown[]) => Promise<unknown>) =>
      handlers.set(name, handler)
  },
  clipboard: {}
}));
vi.mock('../../../../src/main/lyricsAnalysis/sessionManager', () => ({}));
vi.mock('../../../../src/main/logger', () => ({ default: { warn: vi.fn() } }));
vi.mock('../../../../src/main/lyricsAnalysis/analysisWorkerClient', () => ({
  testLyricsAnalysisProviderInWorker: testProvider
}));
vi.mock('../../../../src/main/lyricsAnalysis/providerConfigRepository', () => ({
  getStoredProviderProfile: async () => ({
    baseURL: 'https://configured.invalid/v1',
    modelId: 'dummy',
    apiKey: 'saved-key'
  })
}));

const { registerLyricsAnalysisIpc } = await import('../../../../src/main/lyricsAnalysis/ipc');
registerLyricsAnalysisIpc();

beforeEach(() => {
  testProvider.mockClear();
});

test('connection test never forwards a stored key to a changed destination', async () => {
  const handler = handlers.get('app/lyricsAnalysis/testProvider')!;
  const input = { profileId: 'test', baseURL: 'https://new.invalid' };
  expect(await handler(null, input)).toMatchObject({ ok: false, errorCode: 'authFailed' });
  expect(testProvider).not.toHaveBeenCalled();
  await handler(null, { ...input, apiKey: 'replacement' });
  expect(testProvider).toHaveBeenCalledWith({
    baseURL: input.baseURL,
    modelId: 'dummy',
    apiKey: 'replacement'
  });
});

test('explicit reuse works at the same normalized endpoint', async () => {
  const handler = handlers.get('app/lyricsAnalysis/testProvider')!;
  await handler(null, { profileId: 'test', baseURL: 'https://configured.invalid/v1/' });
  expect(testProvider).toHaveBeenCalledWith({
    baseURL: 'https://configured.invalid/v1',
    modelId: 'dummy',
    apiKey: 'saved-key'
  });
});
