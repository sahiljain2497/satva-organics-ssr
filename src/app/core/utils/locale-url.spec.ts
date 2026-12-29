import {
  buildAlternateUrls,
  stripLocalePrefix,
  toLocalePath,
  withTrailingSlash,
} from './locale-url';

const ORIGIN = 'https://satvaorganic.org';

describe('locale-url helpers', () => {
  it('does not strip /hi from /himachal-pradesh', () => {
    expect(stripLocalePrefix('/himachal-pradesh')).toBe('/himachal-pradesh');
    expect(stripLocalePrefix('/himachal-pradesh/')).toBe('/himachal-pradesh/');
    expect(stripLocalePrefix('/hi/himachal-pradesh')).toBe('/himachal-pradesh');
    expect(stripLocalePrefix('/hi/himachal-pradesh/')).toBe('/himachal-pradesh/');
  });

  it('strips /hi only at a path boundary', () => {
    expect(stripLocalePrefix('/')).toBe('/');
    expect(stripLocalePrefix('/hi')).toBe('/');
    expect(stripLocalePrefix('/hi/')).toBe('/');
    expect(stripLocalePrefix('/hi/contact')).toBe('/contact');
    expect(stripLocalePrefix('/history')).toBe('/history');
    expect(stripLocalePrefix('/hidden')).toBe('/hidden');
  });

  it('adds trailing slashes without doubling', () => {
    expect(withTrailingSlash('/')).toBe('/');
    expect(withTrailingSlash('/contact')).toBe('/contact/');
    expect(withTrailingSlash('/contact/')).toBe('/contact/');
    expect(withTrailingSlash('/blogs/slug')).toBe('/blogs/slug/');
    expect(withTrailingSlash('/#products')).toBe('/#products');
    expect(withTrailingSlash('/contact?x=1')).toBe('/contact/?x=1');
  });

  it('builds locale paths for href attributes', () => {
    expect(toLocalePath('/contact', false)).toBe('/contact/');
    expect(toLocalePath('/contact', true)).toBe('/hi/contact/');
    expect(toLocalePath('/', false)).toBe('/');
    expect(toLocalePath('/', true)).toBe('/hi/');
    expect(toLocalePath('/#benefits', false)).toBe('/#benefits');
    expect(toLocalePath('/#benefits', true)).toBe('/hi/#benefits');
    expect(toLocalePath('/himachal-pradesh', false)).toBe('/himachal-pradesh/');
    expect(toLocalePath('/himachal-pradesh', true)).toBe('/hi/himachal-pradesh/');
  });

  it('builds reciprocal alternates for Himachal, home, and normal routes', () => {
    const cases = [
      '/himachal-pradesh',
      '/hi/himachal-pradesh',
      '/',
      '/hi/',
      '/hi',
      '/contact',
      '/hi/contact',
      '/blogs/a-slug',
    ];

    for (const route of cases) {
      const { en, hi } = buildAlternateUrls(ORIGIN, route);
      expect(en.startsWith(ORIGIN + '/')).toBe(true);
      expect(hi.startsWith(ORIGIN + '/hi')).toBe(true);
      expect(en).not.toContain('orgmachal');
      expect(hi).not.toContain('/hi/hi/');
      expect(en.endsWith('/') || en.includes('/#')).toBe(true);
      expect(hi.endsWith('/') || hi.includes('/#')).toBe(true);
    }

    expect(buildAlternateUrls(ORIGIN, '/himachal-pradesh')).toEqual({
      en: `${ORIGIN}/himachal-pradesh/`,
      hi: `${ORIGIN}/hi/himachal-pradesh/`,
    });
    expect(buildAlternateUrls(ORIGIN, '/hi/himachal-pradesh')).toEqual({
      en: `${ORIGIN}/himachal-pradesh/`,
      hi: `${ORIGIN}/hi/himachal-pradesh/`,
    });
    expect(buildAlternateUrls(ORIGIN, '/')).toEqual({
      en: `${ORIGIN}/`,
      hi: `${ORIGIN}/hi/`,
    });
    expect(buildAlternateUrls(ORIGIN, '/hi/')).toEqual({
      en: `${ORIGIN}/`,
      hi: `${ORIGIN}/hi/`,
    });
    expect(buildAlternateUrls(ORIGIN, '/contact')).toEqual({
      en: `${ORIGIN}/contact/`,
      hi: `${ORIGIN}/hi/contact/`,
    });
  });
});
