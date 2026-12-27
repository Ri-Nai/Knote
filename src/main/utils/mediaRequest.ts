/** Only explicit web links may leave the app through the OS browser. */
export function externalWebLink(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  try {
    const url = new URL(raw);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password)
      return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}

export function localMediaUrl(filePath: string): string {
  const parts = filePath.replaceAll('\\', '/').replace(/^\/+/, '').split('/');
  return (
    'knote://localfiles/' +
    parts.map((part) => encodeURIComponent(part).replace(/%3A/gi, ':')).join('/')
  );
}

/** Single HTTP byte range requested by Chromium, including open-ended and suffix ranges. */
export function mediaRange(header: string, size: number) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if (!match || size <= 0 || !(match[1] || match[2])) return undefined;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return start <= end && start < size ? { start, end } : undefined;
}
