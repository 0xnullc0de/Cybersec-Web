/**
 * Validates that a URL is safe for use in <a href>, <img src>, or <iframe>.
 * Permits only relative paths starting with '/' (not '//') or http(s) URLs.
 * Rejects javascript:, data:, vbscript:, file:, etc.
 */
export function sanitizeSafeUrl(url: string | undefined | null): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  // Relative path inside app (disallow protocol-relative //evil.com)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
    return null;
  } catch {
    return null;
  }
}
