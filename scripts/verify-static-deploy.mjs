/**
 * Verifies either the local static build (dist/satva-angular/browser) or a live
 * Cloudflare Pages URL against public/sitemap.xml.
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
const sitemapPath = path.join(projectRoot, 'public/sitemap.xml');

function getSitemapPaths() {
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  return [...xml.matchAll(/<loc>(https:\/\/satvaorganic\.org[^<]*)<\/loc>/g)].map((m) =>
    m[1].slice(SITE_ORIGIN.length) || '/',
  );
}

function checkHtml(label, html, routePath) {
  const errors = [];
  if (html.includes('localhost')) {
    errors.push(`${label}: contains localhost reference`);
  }
  if (!html.includes(`href="${SITE_ORIGIN}/"`) && routePath === '/') {
    errors.push(`${label}: missing production hreflang/canonical origin`);
  }
  if (routePath === '/hi/' && !/<title>[^<]*सत्वा[^<]*<\/title>/.test(html)) {
    errors.push(`${label}: /hi/ title is not localized to Hindi`);
  }
  if (!html.includes('rel="canonical"')) {
    errors.push(`${label}: missing canonical tag`);
  }
  if (!html.includes('hreflang="hi"')) {
    errors.push(`${label}: missing Hindi hreflang`);
  }
  return errors;
}

function verifyLocal() {
  const paths = getSitemapPaths();
  const errors = [];

  for (const required of ['_headers', '_redirects', '404.html', 'robots.txt', 'sitemap.xml']) {
    if (!fs.existsSync(path.join(browserDir, required))) {
      errors.push(`Missing required file: ${required}`);
    }
  }

  for (const routePath of paths) {
    const rel = routePath.replace(/^\/+|\/+$/g, '');
    const file = path.join(browserDir, rel ? `${rel}/index.html` : 'index.html');
    if (!fs.existsSync(file)) {
      errors.push(`Missing prerendered file for ${routePath}: ${file}`);
      continue;
    }
    const html = fs.readFileSync(file, 'utf8');
    errors.push(...checkHtml(routePath, html, routePath));
  }

  if (errors.length > 0) {
    console.error(`[verify:static] FAILED (${errors.length} issues):`);
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  console.log(`[verify:static] OK: ${paths.length} local static routes + Cloudflare config verified.`);
}

async function verifyRemote(baseUrl) {
  const base = baseUrl.replace(/\/$/, '');
  const paths = getSitemapPaths();
  const errors = [];

  for (const routePath of paths) {
    const url = `${base}${routePath}`;
    const res = await fetch(url, { redirect: 'follow' });
    if (res.status !== 200) {
      errors.push(`${routePath}: expected 200, got ${res.status}`);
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

  console.log(`[verify:static] OK: ${paths.length} live routes + 404 verified on ${base}.`);
}

const targetUrl = process.argv[2];
if (targetUrl) {
  await verifyRemote(targetUrl);
} else {
  verifyLocal();
}
