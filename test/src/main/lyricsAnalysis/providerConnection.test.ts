import { afterEach, expect, test, vi } from 'vitest';

import { testLyricsAnalysisProvider } from '../../../../src/main/lyricsAnalysis/providerGateway';

afterEach(() => vi.unstubAllGlobals());

test.each([
  [429, 'insufficient_quota', 'quota', '12', 12000],
  [429, 'rate_limit_exceeded', 'rate', '2.5', 2500],
  [429, 'other', undefined, 'unknown', undefined],
  [401, 'insufficient_quota', undefined, '10', undefined]
] as const)('connection test handles HTTP %i (%s)', async (status, code, reason, header, delay) => {
  const fetch = vi.fn(async () =>
    Response.json(
      { error: { code, message: 'private provider detail' } },
      { status, headers: { 'Retry-After': header } }
    )
  );
  vi.stubGlobal('fetch', fetch);
  const result = await testLyricsAnalysisProvider({
    baseURL: 'https://example.invalid/v1',
    apiKey: 'test-only',
    modelId: 'test'
  });
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(result).toMatchObject({ ok: false, statusCode: status });
  expect(result.limitReason).toBe(reason);
  expect(result.retryAfterMs).toBe(delay);
  expect(JSON.stringify(result)).not.toContain('private provider detail');
});

test.each([
  'https://api.deepseek.com',
  'https://api.deepseek.com/v1',
  'https://example.invalid/v1'
])(
  'uses the exact chat endpoint and provider-specific connection options for %s',
  async (baseURL) => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) =>
      Response.json({ choices: [{ message: { content: 'ok' } }] })
    );
    vi.stubGlobal('fetch', fetch);
    const result = await testLyricsAnalysisProvider({
      baseURL,
      apiKey: 'test-only',
      modelId: 'deepseek-flash'
    });
    expect(result.ok).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0];
    expect(String(url)).toBe(baseURL + '/chat/completions');
    const body = JSON.parse(String(init.body));
    expect(body.model).toBe('deepseek-flash');
    expect(body.thinking).toEqual(
      baseURL.includes('example.invalid') ? undefined : { type: 'disabled' }
    );
  }
);

test.each([
  'http://example.invalid/v1',
  'https://guest:password@example.invalid/v1',
  'https://example.invalid/v1?api_key=private',
  'file:///tmp/data'
])('rejects unsafe endpoints without a network request (%s)', async (baseURL) => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  const result = await testLyricsAnalysisProvider({ baseURL, apiKey: 'dummy', modelId: 'test' });
  expect(fetch).not.toHaveBeenCalled();
  expect(result.ok).toBe(false);
  expect(result.message).not.toContain(baseURL);
});
