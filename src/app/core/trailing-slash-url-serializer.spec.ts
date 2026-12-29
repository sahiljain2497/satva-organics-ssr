import { TrailingSlashUrlSerializer } from './trailing-slash-url-serializer';

describe('TrailingSlashUrlSerializer', () => {
  const serializer = new TrailingSlashUrlSerializer();

  it('serializes routes with a trailing slash', () => {
    expect(serializer.serialize(serializer.parse('/contact'))).toBe('/contact/');
    expect(serializer.serialize(serializer.parse('/blogs/a-slug'))).toBe('/blogs/a-slug/');
    expect(serializer.serialize(serializer.parse('/'))).toBe('/');
  });

  it('parses trailing-slash URLs to the same tree as slashless ones', () => {
    const a = serializer.parse('/himachal-pradesh/');
    const b = serializer.parse('/himachal-pradesh');
    expect(serializer.serialize(a)).toBe(serializer.serialize(b));
  });
});
