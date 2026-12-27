// Shared by the profile form, main process and utility worker. Reject credentials
// and query strings before a URL can be persisted, logged or sent to the SDK.
export const normalizeLyricsProviderURL = (raw: string): string | undefined => {
  const value = raw.trim();
  if (!value || /[\s\\?#]/.test(value)) return undefined;
  try {
    const url = new URL(value.includes('://') ? value : 'https://' + value);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) return undefined;
    if (!url.hostname || url.username || url.password) return undefined;
    return url.origin + url.pathname.replace(/\/+$/, '');
  } catch {
    return undefined;
  }
};
