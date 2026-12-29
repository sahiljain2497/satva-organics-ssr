import { DOCUMENT } from '@angular/common';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { routes } from '../../app.routes';
import { SeoService } from './seo.service';

describe('SeoService', () => {
  it('always uses https://satvaorganic.org for hreflang and og:url in English', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: LOCALE_ID, useValue: 'en-US' }],
    });

    const router = TestBed.inject(Router);
    await router.navigateByUrl('/apple-orchards');

    const seo = TestBed.inject(SeoService);
    seo.setPageSeo({
      title: 'Apple Orchards',
      description: 'Guide',
      canonicalUrl: 'https://satvaorganic.org/apple-orchards',
    });

    const doc = TestBed.inject(DOCUMENT);
    const ogUrl = doc.querySelector('meta[property="og:url"]')?.getAttribute('content');
    const enAlt = doc
      .querySelector('link[rel="alternate"][hreflang="en"]')
      ?.getAttribute('href');
    const hiAlt = doc
      .querySelector('link[rel="alternate"][hreflang="hi"]')
      ?.getAttribute('href');

    expect(ogUrl).toBe('https://satvaorganic.org/apple-orchards');
    expect(enAlt).toBe('https://satvaorganic.org/apple-orchards');
    expect(hiAlt).toBe('https://satvaorganic.org/hi/apple-orchards');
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
      canonicalUrl: 'https://satvaorganic.org/',
    });

    const doc = TestBed.inject(DOCUMENT);
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href');
    const ogUrl = doc.querySelector('meta[property="og:url"]')?.getAttribute('content');

    expect(canonical).toBe('https://satvaorganic.org/hi/');
    expect(ogUrl).toBe('https://satvaorganic.org/hi/');
  });
});
