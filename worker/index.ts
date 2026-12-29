/**
 * Permanent trailing-slash redirects for HTML routes.
 *
 * Cloudflare Workers static assets (`html_handling: auto-trailing-slash`)
 * issue 307 Temporary Redirects for `/page` → `/page/`. Search Console keeps
 * the non-slash URL as canonical when the redirect is temporary.
 *
 * This Worker runs first (`assets.run_worker_first`) and returns 301 instead.
 * File-extension paths, `/`, and already-slashed URLs pass through to assets.
 */

export interface AssetEnv {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
}

const FILE_EXTENSION = /\.[a-zA-Z0-9]+$/;

export function shouldPermanentSlashRedirect(pathname: string): boolean {
  if (!pathname || pathname === '/' || pathname.endsWith('/')) {
    return false;
  }
  const lastSegment = pathname.split('/').pop() ?? '';
  return !FILE_EXTENSION.test(lastSegment);
}

export function canonicalSlashLocation(url: URL): string {
  const canonical = new URL(url.toString());
  canonical.pathname = `${url.pathname}/`;
  return canonical.toString();
}

export default {
  async fetch(request: Request, env: AssetEnv): Promise<Response> {
    const method = request.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD') {
      const url = new URL(request.url);
      if (shouldPermanentSlashRedirect(url.pathname)) {
        return new Response(null, {
          status: 301,
          headers: { Location: canonicalSlashLocation(url) },
        });
      }
    }

    return env.ASSETS.fetch(request);
  },
};
