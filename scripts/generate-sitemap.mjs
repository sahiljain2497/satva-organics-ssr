import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import vm from 'node:vm';
import ts from 'typescript';

const SITE_URL = (process.env.SITE_URL || 'https://satvaorganic.org').replace(/\/$/, '');

const projectRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const publicDir = path.join(projectRoot, 'public');

const CORE_ROUTES = [
  { path: '/', lastmod: null },
  { path: '/blogs', lastmod: null },
  { path: '/contact', lastmod: null },
];

/** lastmod for regional / supply pages (update when those pages change materially). */
const REGIONAL_LASTMOD = '2026-05-17';

/** lastmod for buyer pages (stable; bump when buyer JSON content changes). */
const BUYER_LASTMOD = '2026-05-17';

const HREFLANG_TAGS = [
  { hreflang: 'en-IN', locale: 'en' },
  { hreflang: 'en', locale: 'en' },
  { hreflang: 'hi-IN', locale: 'hi' },
  { hreflang: 'hi', locale: 'hi' },
  { hreflang: 'x-default', locale: 'en' },
];

/** Read buyer, state, and pan-India paths from app.routes.ts so sitemap stays in sync. */
function loadAppRoutePaths() {
  const routesPath = path.join(projectRoot, 'src/app/app.routes.ts');
  const content = fs.readFileSync(routesPath, 'utf8');
  const routes = [];

  for (const match of content.matchAll(/buyerPageRoute\('([^']+)'\)/g)) {
    routes.push({ path: `/${match[1]}`, lastmod: BUYER_LASTMOD });
  }

  for (const match of content.matchAll(/statePageRoute\('([^']+)'\)/g)) {
    routes.push({ path: `/${match[1]}`, lastmod: REGIONAL_LASTMOD });
  }

  if (/path:\s*'pan-india-supply'/.test(content)) {
    routes.push({ path: '/pan-india-supply', lastmod: REGIONAL_LASTMOD });
  }

  return routes;
}

function getStaticRoutes() {
  return [...CORE_ROUTES, ...loadAppRoutePaths()];
}

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function safeXml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function toLastmod(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function withTrailingSlash(pathname) {
  if (pathname === '/' || pathname.endsWith('/')) return pathname;
  return `${pathname}/`;
}

function buildLocaleUrls(routePath) {
  const normalizedPath = withTrailingSlash(routePath === '/' ? '/' : routePath);
  const enPath = normalizedPath;
  const hiPath = normalizedPath === '/' ? '/hi/' : `/hi${normalizedPath}`;

  return {
    en: `${SITE_URL}${enPath}`,
    hi: `${SITE_URL}${hiPath}`,
  };
}

function loadTsExports(tsFilePath) {
  const code = fs.readFileSync(tsFilePath, 'utf8');
  const out = ts.transpileModule(code, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
    fileName: tsFilePath,
  });
  const mod = { exports: {} };
  const dir = path.dirname(tsFilePath);
  const sandbox = {
    module: mod,
    exports: mod.exports,
    require: (id) => {
      const resolved = id.startsWith('.') ? path.resolve(dir, id.replace(/\.js$/, '.ts')) : id;
      if (resolved.includes('blog-post.model')) {
        return loadTsExports(path.join(dir, 'blog-post.model.ts'));
      }
      throw new Error(`Unexpected require() in ${tsFilePath}: ${id}`);
    },
    console,
    process,
  };
  vm.runInNewContext(out.outputText, sandbox, { filename: tsFilePath });
  return mod.exports;
}

function main() {
  ensureDir(publicDir);

  const blogsDataPath = path.join(projectRoot, 'src/app/blogs/blogs-en.data.ts');
  const { BLOGS_EN } = loadTsExports(blogsDataPath);

  const urls = [];

  for (const route of getStaticRoutes()) {
    const alternates = buildLocaleUrls(route.path);

    urls.push({
      loc: alternates.en,
      lastmod: route.lastmod,
      alternates,
    });
    urls.push({
      loc: alternates.hi,
      lastmod: route.lastmod,
      alternates,
    });
  }

  for (const blog of BLOGS_EN ?? []) {
    if (!blog?.slug) continue;
    const alternates = buildLocaleUrls(`/blogs/${blog.slug}`);
    const lastmod = toLastmod(blog.updatedDate || blog.date);

    urls.push({
      loc: alternates.en,
      lastmod,
      alternates,
    });
    urls.push({
      loc: alternates.hi,
      lastmod,
      alternates,
    });
  }

  const seen = new Set();
  const uniqueUrls = [];
  for (const u of urls) {
    if (seen.has(u.loc)) continue;
    seen.add(u.loc);
    uniqueUrls.push(u);
  }

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" ` +
    `xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    uniqueUrls
      .map((u) => {
        const lastmod = u.lastmod ? `<lastmod>${safeXml(u.lastmod)}</lastmod>` : '';
        const alternates = u.alternates
          ? HREFLANG_TAGS.map(({ hreflang, locale }) => {
              const href = locale === 'hi' ? u.alternates.hi : u.alternates.en;
              return `<xhtml:link rel="alternate" hreflang="${safeXml(hreflang)}" href="${safeXml(href)}" />`;
            }).join('')
          : '';
        return `  <url><loc>${safeXml(u.loc)}</loc>${alternates}${lastmod}</url>`;
      })
      .join('\n') +
    `\n</urlset>\n`;

  const robots = `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`;

  fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), xml, 'utf8');
  fs.writeFileSync(path.join(publicDir, 'robots.txt'), robots, 'utf8');

  console.log(`[sitemap] Wrote ${uniqueUrls.length} URLs to public/sitemap.xml`);
  console.log(`[sitemap] Wrote public/robots.txt`);
}

main();
