/**
 * Verifies either the local static build (dist/satva-angular/browser) or a live
 * Cloudflare Pages URL against sitemap.xml.
 *
 * Usage:
 *   node scripts/verify-static-deploy.mjs
 *   node scripts/verify-static-deploy.mjs https://your-preview.pages.dev
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const SITE_ORIGIN = 'https://satvaorganic.org';
const projectRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const browserDir = path.join(projectRoot, 'dist/satva-angular/browser');

const REQUIRED_HREFLANG = ['en', 'en-IN', 'hi', 'hi-IN', 'x-default'];
const FILE_HREF = /\.(?:xml|txt|png|jpe?g|webp|gif|svg|ico|js|css|json|webmanifest|mp4|pdf)(?:[?#].*)?$/i;

function resolveSitemapPath() {
  const distSitemap = path.join(browserDir, 'sitemap.xml');
  if (fs.existsSync(distSitemap)) return distSitemap;
  return path.join(projectRoot, 'public/sitemap.xml');
}

function getSitemapEntries(xml) {
  return [...xml.matchAll(/<loc>(https:\/\/satvaorganic\.org[^<]*)<\/loc>/g)].map((m) => m[1]);
}

function locToRoutePath(loc) {
  return loc.slice(SITE_ORIGIN.length) || '/';
}

function expectedAlternates(routePath) {
  const isHi = routePath === '/hi/' || routePath.startsWith('/hi/');
  const unprefixed =
    routePath === '/hi/' ? '/' : routePath.startsWith('/hi/') ? routePath.slice(3) : routePath;
  const slashed = unprefixed.endsWith('/') ? unprefixed : `${unprefixed}/`;
  return {
    en: `${SITE_ORIGIN}${slashed}`,
    hi: slashed === '/' ? `${SITE_ORIGIN}/hi/` : `${SITE_ORIGIN}/hi${slashed}`,
    self: isHi
      ? slashed === '/'
        ? `${SITE_ORIGIN}/hi/`
        : `${SITE_ORIGIN}/hi${slashed}`
      : `${SITE_ORIGIN}${slashed}`,
  };
}

function attr(html, selectorRel, extra = '') {
  const re = extra
    ? new RegExp(
        `<link[^>]*rel="${selectorRel}"[^>]*${extra}[^>]*href="([^"]+)"|<link[^>]*${extra}[^>]*rel="${selectorRel}"[^>]*href="([^"]+)"`,
        'i',
      )
    : new RegExp(`<link[^>]*rel="${selectorRel}"[^>]*href="([^"]+)"`, 'i');
  const m = html.match(re);
  return m?.[1] || m?.[2] || null;
}

function hreflangHref(html, lang) {
  const re = new RegExp(
    `<link[^>]*rel="alternate"[^>]*hreflang="${lang}"[^>]*href="([^"]+)"|<link[^>]*hreflang="${lang}"[^>]*rel="alternate"[^>]*href="([^"]+)"`,
    'i',
  );
  const m = html.match(re);
  return m?.[1] || m?.[2] || null;
}

function ogUrl(html) {
  const m = html.match(
    /<meta[^>]*property="og:url"[^>]*content="([^"]+)"|<meta[^>]*content="([^"]+)"[^>]*property="og:url"/,
  );
  return m?.[1] || m?.[2] || null;
}

function metaNameContent(html, name) {
  const re = new RegExp(
    `<meta[^>]*name="${name}"[^>]*content="([^"]*)"|<meta[^>]*content="([^"]*)"[^>]*name="${name}"`,
    'i',
  );
  const m = html.match(re);
  return m?.[1] || m?.[2] || '';
}

function pageTitle(html) {
  return html.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim() ?? '';
}

function withoutBlogInnerHtml(html) {
  return html.replace(/<div class="blog-content"[^>]*>[\s\S]*?<\/div>/g, '');
}

function parseJsonLd(html) {
  const blocks = [];
  for (const m of html.matchAll(
    /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      blocks.push(JSON.parse(m[1]));
    } catch {
      blocks.push(null);
    }
  }
  return blocks.filter(Boolean);
}

function walkHtmlFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkHtmlFiles(full));
    } else if (entry.name.endsWith('.html')) {
      results.push(full);
    }
  }
  return results;
}

function isSitePageHref(href) {
  if (!href) return false;
  if (href.startsWith('tel:') || href.startsWith('mailto:') || href.startsWith('javascript:')) {
    return false;
  }
  let url = href;
  if (url.startsWith(SITE_ORIGIN)) url = url.slice(SITE_ORIGIN.length) || '/';
  if (!url.startsWith('/')) return false;
  const pathOnly = url.split(/[?#]/)[0];
  if (FILE_HREF.test(pathOnly) || pathOnly.startsWith('/assets/')) return false;
  return true;
}

function checkHtml(label, html, routePath) {
  const errors = [];
  const expected = expectedAlternates(routePath);
  const isHindi = routePath === '/hi/' || routePath.startsWith('/hi/');

  if (/localhost(:\d+)?/i.test(html)) {
    errors.push(`${label}: contains localhost reference`);
  }
  if (/satvaorganic\.org[a-z]/i.test(html)) {
    errors.push(`${label}: malformed origin concatenation (e.g. orgmachal-pradesh)`);
  }
  if (isHindi && html.includes('/hi/hi/')) {
    errors.push(`${label}: contains doubled /hi/hi/ path`);
  }

  const canonical = attr(html, 'canonical');
  if (!canonical) {
    errors.push(`${label}: missing canonical tag`);
  } else if (canonical !== expected.self) {
    errors.push(`${label}: canonical ${canonical} !== ${expected.self}`);
  }

  const pageOg = ogUrl(html);
  if (pageOg && pageOg !== expected.self) {
    errors.push(`${label}: og:url ${pageOg} !== ${expected.self}`);
  }

  for (const lang of REQUIRED_HREFLANG) {
    const href = hreflangHref(html, lang);
    if (!href) {
      errors.push(`${label}: missing hreflang="${lang}"`);
      continue;
    }
    const want = lang.startsWith('hi') ? expected.hi : expected.en;
    if (href !== want) {
      errors.push(`${label}: hreflang="${lang}" is ${href}, expected ${want}`);
    }
  }

  const inspectable = withoutBlogInnerHtml(html);
  for (const m of inspectable.matchAll(/\bhref="([^"]+)"/g)) {
    const href = m[1];
    if (href.includes('/hi/hi/')) {
      errors.push(`${label}: href ${href} has /hi/hi/`);
    }
    if (!isSitePageHref(href)) continue;
    const pathOnly = (href.startsWith('http') ? new URL(href).pathname : href.split(/[?#]/)[0]) || '/';
    if (pathOnly !== '/' && !pathOnly.endsWith('/')) {
      errors.push(`${label}: internal href ${href} is missing a trailing slash`);
    }
  }

  if (isHindi) {
    for (const block of parseJsonLd(html)) {
      const nodes = Array.isArray(block) ? block : [block];
      for (const node of nodes) {
        if (node['@type'] === 'BreadcrumbList') {
          for (const item of node.itemListElement ?? []) {
            const url = item.item;
            if (typeof url === 'string' && url.startsWith(SITE_ORIGIN) && !url.includes('/hi')) {
              errors.push(`${label}: BreadcrumbList URL is not localized: ${url}`);
            }
          }
        }
        if (node['@type'] === 'BlogPosting') {
          const id = node.mainEntityOfPage?.['@id'];
          if (typeof id === 'string' && id.startsWith(SITE_ORIGIN) && !id.includes('/hi')) {
            errors.push(`${label}: BlogPosting.mainEntityOfPage is not localized: ${id}`);
          }
        }
      }
    }
  }

  const title = pageTitle(html);
  const description = metaNameContent(html, 'description').trim();
  if (!title) {
    errors.push(`${label}: missing <title>`);
  } else if (title.length > 80) {
    errors.push(`${label}: title is ${title.length} chars (max 80): ${title}`);
  }
  if (!description) {
    errors.push(`${label}: missing meta description`);
  } else if (description.length < 70 || description.length > 185) {
    errors.push(
      `${label}: meta description is ${description.length} chars (want 70–185)`,
    );
  }

  if (routePath === '/hi/' && !/<title>[^<]*सत्वा[^<]*<\/title>/.test(html)) {
    errors.push(`${label}: /hi/ title is not localized to Hindi`);
  }

  if (isHindi && routePath.startsWith('/hi/blogs/') && routePath !== '/hi/blogs/') {
    const bodyMatch = html.match(/<div class="blog-content"[^>]*>([\s\S]*?)<\/div>/);
    const body = bodyMatch?.[1] ?? '';
    for (const m of body.matchAll(/href="([^"]+)"/g)) {
      const href = m[1];
      if (!isSitePageHref(href)) continue;
      const pathOnly = (href.startsWith('http') ? new URL(href).pathname : href.split(/[?#]/)[0]) || '/';
      if (pathOnly.startsWith('/') && !pathOnly.startsWith('/hi/') && pathOnly !== '/') {
        errors.push(`${label}: unlocalized English link in Hindi blog body: ${href}`);
      }
    }
    if (!html.includes('blog-sales-cta')) {
      errors.push(`${label}: missing localized sales CTA`);
    }
    if (!html.includes('blog-faqs')) {
      errors.push(`${label}: missing visible FAQs`);
    }
    if (/Need crop-wise guidance or bulk supply\?/.test(html)) {
      errors.push(`${label}: English sales CTA prompt leaked into Hindi blog`);
    }
  }

  if (!isHindi && routePath.startsWith('/blogs/') && routePath !== '/blogs/') {
    if (!html.includes('blog-sales-cta')) {
      errors.push(`${label}: missing sales CTA`);
    }
    if (!html.includes('blog-faqs')) {
      errors.push(`${label}: missing visible FAQs`);
    }
  }

  return errors;
}

function checkSitemap(xml) {
  const errors = [];
  if (/localhost/i.test(xml)) {
    errors.push('sitemap.xml: contains localhost reference');
  }
  if (/satvaorganic\.org[a-z]/i.test(xml)) {
    errors.push('sitemap.xml: malformed origin concatenation');
  }
  if (xml.includes('/hi/hi/')) {
    errors.push('sitemap.xml: contains /hi/hi/');
  }

  const locs = getSitemapEntries(xml);
  const today = new Date().toISOString().slice(0, 10);
  for (const loc of locs) {
    if (!loc.endsWith('/')) {
      errors.push(`sitemap.xml: loc missing trailing slash: ${loc}`);
    }
    if (!loc.includes('bulk-vermicompost')) continue;
    const escaped = loc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const block = xml.match(new RegExp(`<url>\\s*<loc>${escaped}</loc>(?:(?!</url>)[\\s\\S])*</url>`))?.[0];
    if (block?.includes(`<lastmod>${today}</lastmod>`)) {
      errors.push(`sitemap.xml: buyer lastmod reset to build date ${today}`);
    }
  }
  return { errors, locs };
}

function fileForRoute(routePath) {
  const rel = routePath.replace(/^\/+|\/+$/g, '');
  return path.join(browserDir, rel ? `${rel}/index.html` : 'index.html');
}

function verifyLocal() {
  const errors = [];

  if (!fs.existsSync(browserDir)) {
    console.error(`[verify:static] FAILED: missing ${browserDir}. Run npm run build:prod first.`);
    process.exit(1);
  }

  for (const required of ['_headers', '_redirects', '404.html', 'robots.txt', 'sitemap.xml', 'llms.txt']) {
    if (!fs.existsSync(path.join(browserDir, required))) {
      errors.push(`Missing required file: ${required}`);
    }
  }

  const wranglerPath = path.join(projectRoot, 'wrangler.jsonc');
  const wrangler = fs.existsSync(wranglerPath) ? fs.readFileSync(wranglerPath, 'utf8') : '';
  if (!wrangler.includes('worker/index.ts') || !/"main"\s*:/.test(wrangler)) {
    errors.push('wrangler.jsonc: missing Worker main (worker/index.ts) for 301 trailing-slash redirects');
  }
  if (!wrangler.includes('run_worker_first')) {
    errors.push('wrangler.jsonc: missing run_worker_first so html_handling 307 would win');
  }
  if (!fs.existsSync(path.join(projectRoot, 'worker/index.ts'))) {
    errors.push('Missing worker/index.ts');
  }
  const redirects = fs.existsSync(path.join(browserDir, '_redirects'))
    ? fs.readFileSync(path.join(browserDir, '_redirects'), 'utf8')
    : '';
  if (!redirects.includes('/apple-orchards /apple-orchards/ 301')) {
    errors.push('_redirects: missing 301 for /apple-orchards');
  }

  const sitemapPath = resolveSitemapPath();
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const { errors: sitemapErrors, locs } = checkSitemap(xml);
  errors.push(...sitemapErrors);

  const htmlByRoute = new Map();

  for (const loc of locs) {
    const routePath = locToRoutePath(loc);
    const file = fileForRoute(routePath);
    if (!fs.existsSync(file)) {
      errors.push(`Missing prerendered file for ${routePath}: ${file}`);
      continue;
    }
    const html = fs.readFileSync(file, 'utf8');
    htmlByRoute.set(routePath, html);
    errors.push(...checkHtml(routePath, html, routePath));
  }

  for (const htmlFile of walkHtmlFiles(browserDir)) {
    const html = fs.readFileSync(htmlFile, 'utf8');
    const rel = path.relative(browserDir, htmlFile);
    if (html.includes('/hi/hi/')) {
      errors.push(`${rel}: contains /hi/hi/`);
    }
    if (/localhost(:\d+)?/i.test(html) && !rel.endsWith('404.html')) {
      errors.push(`${rel}: contains localhost reference`);
    }
    if (/satvaorganic\.org[a-z]/i.test(html)) {
      errors.push(`${rel}: malformed origin concatenation`);
    }
  }

  for (const [routePath, html] of htmlByRoute) {
    const expected = expectedAlternates(routePath);
    const isHindi = routePath === '/hi/' || routePath.startsWith('/hi/');
    const counterpart = isHindi ? expected.en : expected.hi;
    const counterpartPath = locToRoutePath(counterpart);
    const otherHtml = htmlByRoute.get(counterpartPath);
    if (!otherHtml) continue;
    const otherCanonical = attr(otherHtml, 'canonical');
    const thisHi = hreflangHref(html, 'hi');
    const thisEn = hreflangHref(html, 'en');
    if (isHindi && thisEn !== otherCanonical) {
      errors.push(`${routePath}: en hreflang ${thisEn} is not reciprocal with ${counterpartPath} canonical`);
    }
    if (!isHindi && thisHi !== otherCanonical) {
      errors.push(`${routePath}: hi hreflang ${thisHi} is not reciprocal with ${counterpartPath} canonical`);
    }
  }

  if (errors.length > 0) {
    console.error(`[verify:static] FAILED (${errors.length} issues):`);
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  console.log(
    `[verify:static] OK: ${locs.length} local static routes + Cloudflare config verified.`,
  );
}

async function verifyRemote(baseUrl) {
  const base = baseUrl.replace(/\/$/, '');
  const sitemapPath = resolveSitemapPath();
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const { errors: sitemapErrors, locs } = checkSitemap(xml);
  const errors = [...sitemapErrors];

  for (const loc of locs) {
    const routePath = locToRoutePath(loc);
    const url = `${base}${routePath}`;
    const res = await fetch(url, { redirect: 'manual' });
    if (res.status !== 200) {
      errors.push(`${routePath}: expected 200 (no redirect), got ${res.status}`);
      continue;
    }
    const html = await res.text();
    errors.push(...checkHtml(routePath, html, routePath));
  }

  const missingRes = await fetch(`${base}/__nonexistent-check-404__`, { redirect: 'manual' });
  if (missingRes.status !== 404) {
    errors.push(`404 check: expected 404, got ${missingRes.status}`);
  }

  if (errors.length > 0) {
    console.error(`[verify:static] FAILED on ${base} (${errors.length} issues):`);
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  console.log(`[verify:static] OK: ${locs.length} live routes + 404 verified on ${base}.`);
}

const targetUrl = process.argv[2];
if (targetUrl) {
  await verifyRemote(targetUrl);
} else {
  verifyLocal();
}
