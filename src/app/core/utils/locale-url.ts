/** Shared locale path helpers for hreflang, canonicals, and internal links. */

const HI_PREFIX = /^\/hi(?=\/|$)/;

/** Strip a leading `/hi` locale prefix only at a path boundary. */
export function stripLocalePrefix(pathname: string): string {
  const path = (pathname.split(/[?#]/)[0] || '/').trim() || '/';
  const stripped = path.replace(HI_PREFIX, '');
  return stripped === '' ? '/' : stripped;
}

/** Ensure a pathname has a trailing slash. Query and hash are left untouched. */
export function withTrailingSlash(urlPath: string): string {
  const raw = urlPath || '/';
  const hashIdx = raw.indexOf('#');
  const queryIdx = raw.indexOf('?');
  let pathEnd = raw.length;
  if (hashIdx >= 0) pathEnd = Math.min(pathEnd, hashIdx);
  if (queryIdx >= 0) pathEnd = Math.min(pathEnd, queryIdx);
  const path = raw.slice(0, pathEnd) || '/';
  const rest = raw.slice(pathEnd);
  if (path.endsWith('/')) {
    return `${path}${rest}`;
  }
  return `${path}/${rest}`;
}

/**
 * Prefix a site-root path for the given locale and normalize trailing slashes.
 * Hash/query suffixes are preserved (`/#products`, `/contact?x=1`).
 */
export function toLocalePath(path: string, isHindi: boolean): string {
  const raw = path.startsWith('/') ? path : `/${path}`;
  const hashIdx = raw.indexOf('#');
  const queryIdx = raw.indexOf('?');
  let pathEnd = raw.length;
  if (hashIdx >= 0) pathEnd = Math.min(pathEnd, hashIdx);
  if (queryIdx >= 0) pathEnd = Math.min(pathEnd, queryIdx);
  const pathname = raw.slice(0, pathEnd) || '/';
  const suffix = raw.slice(pathEnd);
  const slashed = pathname.endsWith('/') ? pathname : `${pathname}/`;

  if (isHindi) {
    return slashed === '/' ? `/hi/${suffix}` : `/hi${slashed}${suffix}`;
  }

  return `${slashed}${suffix}`;
}

export function toAbsoluteUrl(origin: string, path: string, isHindi: boolean): string {
  return `${origin.replace(/\/$/, '')}${toLocalePath(path, isHindi)}`;
}

/** Reciprocal English/Hindi absolute URLs for the current (or given) route. */
export function buildAlternateUrls(
  origin: string,
  routerUrl: string,
): { en: string; hi: string } {
  const pathname = stripLocalePrefix(routerUrl.split('?')[0] ?? '/');
  return {
    en: toAbsoluteUrl(origin, pathname, false),
    hi: toAbsoluteUrl(origin, pathname, true),
  };
}

/** hreflang values emitted on every page and in the sitemap. */
export const HREFLANG_TAGS: ReadonlyArray<{ hreflang: string; locale: 'en' | 'hi' }> = [
  { hreflang: 'en-IN', locale: 'en' },
  { hreflang: 'en', locale: 'en' },
  { hreflang: 'hi-IN', locale: 'hi' },
  { hreflang: 'hi', locale: 'hi' },
  { hreflang: 'x-default', locale: 'en' },
];
