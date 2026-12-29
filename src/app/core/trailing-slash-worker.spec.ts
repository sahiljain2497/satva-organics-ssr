import worker, {
  canonicalSlashLocation,
  shouldPermanentSlashRedirect,
  type AssetEnv,
} from '../../../worker/index';

describe('shouldPermanentSlashRedirect', () => {
  it('leaves roots, slashed HTML paths, and files untouched', () => {
    expect(shouldPermanentSlashRedirect('/')).toBe(false);
    expect(shouldPermanentSlashRedirect('/hi/')).toBe(false);
    expect(shouldPermanentSlashRedirect('/apple-orchards/')).toBe(false);
    expect(shouldPermanentSlashRedirect('/sitemap.xml')).toBe(false);
    expect(shouldPermanentSlashRedirect('/robots.txt')).toBe(false);
    expect(shouldPermanentSlashRedirect('/llms.txt')).toBe(false);
    expect(shouldPermanentSlashRedirect('/404.html')).toBe(false);
    expect(shouldPermanentSlashRedirect('/logo.webp')).toBe(false);
    expect(shouldPermanentSlashRedirect('/main-abc123.js')).toBe(false);
    expect(shouldPermanentSlashRedirect('/styles-abc.css')).toBe(false);
    expect(shouldPermanentSlashRedirect('/site.webmanifest')).toBe(false);
    expect(shouldPermanentSlashRedirect('/hi/main-abc.js')).toBe(false);
  });

  it('flags inner HTML paths without a trailing slash', () => {
    expect(shouldPermanentSlashRedirect('/apple-orchards')).toBe(true);
    expect(shouldPermanentSlashRedirect('/hi')).toBe(true);
    expect(shouldPermanentSlashRedirect('/hi/blogs')).toBe(true);
    expect(shouldPermanentSlashRedirect('/blogs/hp-apple-farmer-success-satva-vermicompost')).toBe(
      true,
    );
  });
});

describe('canonicalSlashLocation', () => {
  it('appends a slash and keeps the query string', () => {
    const url = new URL('https://satvaorganic.org/apple-orchards?utm=gsc');
    expect(canonicalSlashLocation(url)).toBe(
      'https://satvaorganic.org/apple-orchards/?utm=gsc',
    );
  });
});

describe('worker fetch handler', () => {
  const env: AssetEnv = {
    ASSETS: {
      fetch: async () => new Response('asset', { status: 200 }),
    },
  };

  it('returns 301 for a non-slash HTML path', async () => {
    const res = await worker.fetch(
      new Request('https://satvaorganic.org/apple-orchards?ref=1'),
      env,
    );
    expect(res.status).toBe(301);
    expect(res.headers.get('Location')).toBe(
      'https://satvaorganic.org/apple-orchards/?ref=1',
    );
  });

  it('does not redirect files, roots, or already-slashed paths', async () => {
    for (const url of [
      'https://satvaorganic.org/',
      'https://satvaorganic.org/hi/',
      'https://satvaorganic.org/apple-orchards/',
      'https://satvaorganic.org/sitemap.xml',
      'https://satvaorganic.org/robots.txt',
      'https://satvaorganic.org/llms.txt',
    ]) {
      const res = await worker.fetch(new Request(url), env);
      expect(res.status).toBe(200);
      expect(await res.text()).toBe('asset');
    }
  });
});
