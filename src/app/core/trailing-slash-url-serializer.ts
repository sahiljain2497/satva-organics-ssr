import { DefaultUrlSerializer, UrlTree } from '@angular/router';

import { withTrailingSlash } from './utils/locale-url';

/**
 * Cloudflare Pages serves prerendered directories at trailing-slash URLs.
 * Serialize every router link with a trailing slash, but parse without one
 * so existing `path: 'contact'` routes still match.
 */
export class TrailingSlashUrlSerializer extends DefaultUrlSerializer {
  override parse(url: string): UrlTree {
    const hashIdx = url.indexOf('#');
    const queryIdx = url.indexOf('?');
    let pathEnd = url.length;
    if (hashIdx >= 0) pathEnd = Math.min(pathEnd, hashIdx);
    if (queryIdx >= 0) pathEnd = Math.min(pathEnd, queryIdx);
    const path = url.slice(0, pathEnd).replace(/\/+$/, '') || '/';
    const rest = url.slice(pathEnd);
    return super.parse(`${path}${rest}`);
  }

  override serialize(tree: UrlTree): string {
    return withTrailingSlash(super.serialize(tree));
  }
}
