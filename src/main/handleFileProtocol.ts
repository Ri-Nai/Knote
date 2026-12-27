import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, isAbsolute } from 'node:path';
import { Readable } from 'node:stream';

import mime from 'mime';

import { getNeteaseQualityFromPath, tryGetNeteaseIdFromPath } from '../common/netease';
import logger from './logger';
import { getNeteaseStream } from './netease/catalog';
import { mediaRange } from './utils/mediaRequest';

export const handleFileProtocol = async (req: GlobalRequest) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD')
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    const url = new URL(req.url);

    // NetEase songs stream through this protocol as a proxy: the CDN sends no CORS headers, and
    // the player element (crossOrigin + MediaElementSource) needs a same-scheme response to get
    // audio data through. URLs expire in ~20 minutes, so each request resolves a fresh stream.
    if (url.hostname === 'netease') return await handleNeteaseStreamRoute(req, url);

    if (url.hostname !== 'localfiles') return new Response(null, { status: 404 });
    const decoded = decodeURIComponent(url.pathname);
    const filePath = process.platform === 'win32' ? decoded.replace(/^\/+/, '') : decoded;
    if (!isAbsolute(filePath) || filePath.includes('\0'))
      return new Response(null, { status: 400 });
    const mimeType = mime.getType(filePath) || 'application/octet-stream';
    if (
      !/^(audio|image|video)\//.test(mimeType) &&
      !['.m4r', '.ogg', '.opus', '.aac', '.flac'].includes(extname(filePath).toLowerCase())
    )
      return new Response(null, { status: 415 });
    const info = await stat(filePath);
    if (!info.isFile()) return new Response(null, { status: 404 });
    const headers = new Headers({
      'Content-Type': mimeType,
      'X-Content-Type-Options': 'nosniff',
      'Accept-Ranges': 'bytes',
      'Content-Length': String(info.size),
      'Cache-Control': 'no-cache'
    });
    const range = req.headers.get('range');
    const slice = range && req.method === 'GET' ? mediaRange(range, info.size) : undefined;
    if (range && req.method === 'GET' && !slice)
      return new Response(null, {
        status: 416,
        headers: { 'Content-Range': 'bytes */' + info.size }
      });
    if (slice) {
      headers.set('Content-Range', 'bytes ' + slice.start + '-' + slice.end + '/' + info.size);
      headers.set('Content-Length', String(slice.end - slice.start + 1));
    }
    if (req.method === 'HEAD' || !info.size) return new Response(null, { headers });
    // Backpressure is measured in bytes, rather than buffering the entire file on a slow player.
    const file = createReadStream(filePath, slice);
    const body = Readable.toWeb(file, {
      strategy: { highWaterMark: 256 * 1024, size: (chunk) => chunk.byteLength }
    }) as ReadableStream<Uint8Array>;
    return new Response(body, { status: slice ? 206 : 200, headers });
  } catch (error) {
    if (error instanceof URIError) return new Response(null, { status: 400 });
    if ((error as NodeJS.ErrnoException).code === 'ENOENT')
      return new Response(null, { status: 404 });
    logger.error('Error handling media protocol:', { error }, error);
    return new Response('Internal Server Error', { status: 500 });
  }
};

/**
 * Streams a NetEase CDN file through `knote://`. Streams are never cached: the resolved URL lives
 * only ~20 minutes, so every fetch re-resolves via `song_url_v1`.
 */
const handleNeteaseStreamRoute = async (req: GlobalRequest, url: URL) => {
  const neteaseId = tryGetNeteaseIdFromPath(`${url.protocol}//${url.host}${url.pathname}`);

  if (!neteaseId) {
    return new Response('NetEase song route malformed', { status: 400 });
  }

  const quality = getNeteaseQualityFromPath(url.href);

  let streamInfo;
  try {
    streamInfo = await getNeteaseStream(neteaseId, quality);
  } catch (error) {
    logger.error('Failed to resolve a NetEase stream URL.', { neteaseId, quality, error });
    return new Response('NetEase stream unavailable', { status: 502 });
  }

  // A song without a URL (restricted by VIP-only access, region or removal) cannot be played at
  // all; the renderer treats 4xx as a skip-worthy playback error.
  if (!streamInfo || !streamInfo.playable) {
    return new Response('NetEase stream unavailable', { status: 404 });
  }

  // Content-Length describes the request body. A media GET has none.
  const headers: Record<string, string> = { 'Accept-Encoding': 'identity' };

  const range = req.headers.get('range');
  if (range) headers.Range = range;

  try {
    // Preserving the Range header lets seek requests get 206 bodies; otherwise the CDN answers
    // 200 with the full body. Node fetch (undici) follows the CDN's redirects itself; Electron's
    // net.fetch rejects these URLs with net::ERR_INVALID_ARGUMENT even though they are valid.
    const response = await fetch(streamInfo.url, {
      headers,
      method: req.method,
      signal: req.signal
    });

    const responseHeaders = new Headers();
    for (const headerName of ['content-type', 'content-length', 'content-range', 'accept-ranges']) {
      const value = response.headers.get(headerName);
      if (value) responseHeaders.set(headerName, value);
    }
    // The status (200 / 206) and credited range body come from the CDN reply untouched.
    return new Response(response.body, {
      status: response.status,
      headers: responseHeaders
    });
  } catch (error) {
    const reason = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    let urlHost = '';
    try {
      urlHost = new URL(streamInfo.url).host;
    } catch {
      // The resolved URL itself was malformed; the reason above is the useful part.
    }
    logger.error('Failed to proxy a NetEase stream.', { neteaseId, reason, urlHost });
    return new Response('NetEase stream failed', { status: 502 });
  }
};
