import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, test, vi } from 'vitest';

import { handleFileProtocol } from '../../../src/main/handleFileProtocol';
import { externalWebLink, localMediaUrl, mediaRange } from '../../../src/main/utils/mediaRequest';

vi.mock('../../../src/main/netease/catalog', () => ({
  getNeteaseStream: async () => ({
    playable: true,
    size: 4096,
    url: 'https://example.invalid/audio'
  })
}));
vi.mock('../../../src/main/logger', () => ({ default: { error: vi.fn() } }));
afterEach(() => vi.unstubAllGlobals());

describe('player media transport', () => {
  test('reads exact ranges, supports HEAD and streams paths containing URL syntax', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'knote-test-'));
    try {
      const path = join(dir, '昼 #100% +.wav');
      await writeFile(path, new Uint8Array([0, 1, 2, 3, 4, 5]));
      const url = localMediaUrl(path);
      const get = (range: string) => handleFileProtocol(new Request(url, { headers: { range } }));
      const response = await get('bytes=3-99');
      expect(response.status).toBe(206);
      expect(response.headers.get('content-range')).toBe('bytes 3-5/6');
      expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([3, 4, 5]);
      expect((await get('bytes=99-')).status).toBe(416);
      const head = await handleFileProtocol(new Request(url, { method: 'HEAD' }));
      expect(head.body).toBeNull();
      expect(head.headers.get('content-length')).toBe('6');
      const full = await handleFileProtocol(new Request(url));
      expect((await full.arrayBuffer()).byteLength).toBe(6);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
  test('suffixes, invalid bounds and zero-length files', () => {
    expect(mediaRange('bytes=-3', 7)).toEqual({ start: 4, end: 6 });
    expect(mediaRange('bytes=2-', 7)).toEqual({ start: 2, end: 6 });
    expect(mediaRange('bytes=0-', 0)).toBeUndefined();
    for (const range of ['bytes=4-2', 'bytes=-0', 'bytes=-', 'bytes=1-2,3-4', 'bytes=2oops-'])
      expect(mediaRange(range, 8)).toBeUndefined();
  });
  test('CDN proxy forwards seek and cancellation without a fake GET body length', async () => {
    const fetch = vi.fn(async () => new Response(null, { status: 206 }));
    vi.stubGlobal('fetch', fetch);
    const request = new Request('knote://netease/song/45?quality=standard', {
      headers: { range: 'bytes=8-' }
    });
    expect((await handleFileProtocol(request)).status).toBe(206);
    expect(fetch).toHaveBeenCalledWith('https://example.invalid/audio', {
      method: 'GET',
      signal: request.signal,
      headers: { 'Accept-Encoding': 'identity', Range: 'bytes=8-' }
    });
  });
  test('only opens valid web links without embedded credentials', () => {
    expect(externalWebLink('https://example.org/hello')).toBe('https://example.org/hello');
    for (const input of [
      'file:///tmp/a',
      'javascript:void(0)',
      'knote://localfiles/test',
      'https://a:b@example.org',
      '??'
    ])
      expect(externalWebLink(input)).toBeUndefined();
  });
});
