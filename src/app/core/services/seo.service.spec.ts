import { DOCUMENT } from '@angular/common';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { routes } from '../../app.routes';
import { SeoService } from './seo.service';

const ORIGIN = 'https://satvaorganic.org';

describe('SeoService', () => {
  it('always uses production origin with trailing slashes for hreflang and og:url in English', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: LOCALE_ID, useValue: 'en-US' }],
    });

    const router = TestBed.inject(Router);
    await router.navigateByUrl('/apple-orchards');

    const seo = TestBed.inject(SeoService);
    seo.setPageSeo({
      title: 'Apple Orchards',
      description: 'Guide',
      canonicalUrl: `${ORIGIN}/apple-orchards`,
    });

    const doc = TestBed.inject(DOCUMENT);
    const ogUrl = doc.querySelector('meta[property="og:url"]')?.getAttribute('content');
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href');
    const enAlt = doc.querySelector('link[rel="alternate"][hreflang="en"]')?.getAttribute('href');
    const enInAlt = doc
      .querySelector('link[rel="alternate"][hreflang="en-IN"]')
      ?.getAttribute('href');
    const hiAlt = doc.querySelector('link[rel="alternate"][hreflang="hi"]')?.getAttribute('href');
    const hiInAlt = doc
      .querySelector('link[rel="alternate"][hreflang="hi-IN"]')
      ?.getAttribute('href');

    expect(ogUrl).toBe(`${ORIGIN}/apple-orchards/`);
    expect(canonical).toBe(`${ORIGIN}/apple-orchards/`);
    expect(enAlt).toBe(`${ORIGIN}/apple-orchards/`);
    expect(enInAlt).toBe(`${ORIGIN}/apple-orchards/`);
    expect(hiAlt).toBe(`${ORIGIN}/hi/apple-orchards/`);
    expect(hiInAlt).toBe(`${ORIGIN}/hi/apple-orchards/`);
  });

  it('sets Hindi canonical and hreflang on /hi/', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: LOCALE_ID, useValue: 'hi' }],
    });

    const router = TestBed.inject(Router);
    await router.navigateByUrl('/');

    const seo = TestBed.inject(SeoService);
    seo.setPageSeo({
      title: 'सत्वा ऑर्गेनिक्स',
      description: 'विवरण',
      canonicalUrl: `${ORIGIN}/`,
    });

    const doc = TestBed.inject(DOCUMENT);
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href');
    const ogUrl = doc.querySelector('meta[property="og:url"]')?.getAttribute('content');
    const xDefault = doc
      .querySelector('link[rel="alternate"][hreflang="x-default"]')
      ?.getAttribute('href');

    expect(canonical).toBe(`${ORIGIN}/hi/`);
    expect(ogUrl).toBe(`${ORIGIN}/hi/`);
    expect(xDefault).toBe(`${ORIGIN}/`);
  });

  it('does not mangle Himachal Pradesh hreflang or canonical', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: LOCALE_ID, useValue: 'en-US' }],
    });

    const router = TestBed.inject(Router);
    await router.navigateByUrl('/himachal-pradesh');

    const seo = TestBed.inject(SeoService);
    seo.setPageSeo({
      title: 'Himachal Pradesh',
      description: 'Supply',
    });

    const doc = TestBed.inject(DOCUMENT);
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href');
    const enAlt = doc.querySelector('link[rel="alternate"][hreflang="en"]')?.getAttribute('href');
    const hiAlt = doc.querySelector('link[rel="alternate"][hreflang="hi"]')?.getAttribute('href');
    const ogUrl = doc.querySelector('meta[property="og:url"]')?.getAttribute('content');

    expect(canonical).toBe(`${ORIGIN}/himachal-pradesh/`);
    expect(enAlt).toBe(`${ORIGIN}/himachal-pradesh/`);
    expect(hiAlt).toBe(`${ORIGIN}/hi/himachal-pradesh/`);
    expect(ogUrl).toBe(`${ORIGIN}/himachal-pradesh/`);
    expect(canonical).not.toContain('orgmachal');
  });
});
