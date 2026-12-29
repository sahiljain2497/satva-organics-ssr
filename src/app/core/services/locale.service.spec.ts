import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { routes } from '../../app.routes';
import { LocaleService } from './locale.service';

const ORIGIN = 'https://satvaorganic.org';

describe('LocaleService', () => {
  let service: LocaleService;
  let router: Router;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: LOCALE_ID, useValue: 'en-US' },
      ],
    });

    service = TestBed.inject(LocaleService);
    router = TestBed.inject(Router);
    await router.navigateByUrl('/contact');
  });

  it('detects English locale from LOCALE_ID', () => {
    expect(service.isHindi).toBe(false);
  });

  it('builds English paths without locale prefix and with trailing slashes', () => {
    expect(service.localPath('/contact')).toBe('/contact/');
    expect(service.localPath('/#benefits')).toBe('/#benefits');
    expect(service.localPath('/')).toBe('/');
  });

  it('builds alternate URLs for hreflang', () => {
    expect(service.buildAlternateUrls(ORIGIN)).toEqual({
      en: `${ORIGIN}/contact/`,
      hi: `${ORIGIN}/hi/contact/`,
    });
  });

  it('returns html lang for English', () => {
    expect(service.getHtmlLang()).toBe('en');
  });

  it('keeps /himachal-pradesh intact (does not strip leading /hi)', async () => {
    await router.navigateByUrl('/himachal-pradesh');
    expect(service.buildAlternateUrls(ORIGIN)).toEqual({
      en: `${ORIGIN}/himachal-pradesh/`,
      hi: `${ORIGIN}/hi/himachal-pradesh/`,
    });
  });

  it('builds reciprocal home alternates', async () => {
    await router.navigateByUrl('/');
    expect(service.buildAlternateUrls(ORIGIN)).toEqual({
      en: `${ORIGIN}/`,
      hi: `${ORIGIN}/hi/`,
    });
  });
});

describe('LocaleService (Hindi)', () => {
  let service: LocaleService;
  let router: Router;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: LOCALE_ID, useValue: 'hi' },
      ],
    });

    service = TestBed.inject(LocaleService);
    router = TestBed.inject(Router);
    await router.navigateByUrl('/contact');
  });

  it('detects Hindi locale from LOCALE_ID', () => {
    expect(service.isHindi).toBe(true);
  });

  it('builds Hindi-prefixed paths with trailing slashes', () => {
    expect(service.localPath('/contact')).toBe('/hi/contact/');
    expect(service.localPath('/')).toBe('/hi/');
    expect(service.localPath('/himachal-pradesh')).toBe('/hi/himachal-pradesh/');
  });

  it('returns html lang for Hindi', () => {
    expect(service.getHtmlLang()).toBe('hi');
  });

  it('builds Himachal alternates when the router url is unprefixed', async () => {
    await router.navigateByUrl('/himachal-pradesh');
    expect(service.buildAlternateUrls(ORIGIN)).toEqual({
      en: `${ORIGIN}/himachal-pradesh/`,
      hi: `${ORIGIN}/hi/himachal-pradesh/`,
    });
  });

  it('builds Himachal alternates when the router url includes /hi', async () => {
    await router.navigateByUrl('/hi/himachal-pradesh');
    expect(service.buildAlternateUrls(ORIGIN)).toEqual({
      en: `${ORIGIN}/himachal-pradesh/`,
      hi: `${ORIGIN}/hi/himachal-pradesh/`,
    });
  });

  it('builds home alternates from /hi/', async () => {
    await router.navigateByUrl('/hi/');
    expect(service.buildAlternateUrls(ORIGIN)).toEqual({
      en: `${ORIGIN}/`,
      hi: `${ORIGIN}/hi/`,
    });
  });
});
