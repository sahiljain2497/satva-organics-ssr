import { DEFAULT_OG_IMAGE, SITE_URL } from '../constants/seo.constants';
import { blogPostingSchema, breadcrumbSchema, localBusinessSchema } from './seo-schema';

describe('seo-schema', () => {
  it('includes verified LocalBusiness opening hours and logo', () => {
    const schema = localBusinessSchema() as {
      openingHours: string;
      logo: string;
      url: string;
    };
    expect(schema.openingHours).toBe('Mo-Sa 09:00-19:00');
    expect(schema.logo).toBe(DEFAULT_OG_IMAGE);
    expect(schema.url).toBe(`${SITE_URL}/`);
  });

  it('localizes BreadcrumbList URLs for Hindi with trailing slashes', () => {
    const en = breadcrumbSchema(
      [
        { name: 'Home', path: '/' },
        { name: 'Himachal Pradesh', path: '/himachal-pradesh' },
      ],
      false,
    ) as { itemListElement: { item: string }[] };
    const hi = breadcrumbSchema(
      [
        { name: 'होम', path: '/' },
        { name: 'हिमाचल प्रदेश', path: '/himachal-pradesh' },
      ],
      true,
    ) as { itemListElement: { item: string }[] };

    expect(en.itemListElement[0].item).toBe(`${SITE_URL}/`);
    expect(en.itemListElement[1].item).toBe(`${SITE_URL}/himachal-pradesh/`);
    expect(hi.itemListElement[0].item).toBe(`${SITE_URL}/hi/`);
    expect(hi.itemListElement[1].item).toBe(`${SITE_URL}/hi/himachal-pradesh/`);
  });

  it('localizes BlogPosting mainEntityOfPage for Hindi', () => {
    const post = {
      title: 'Guide',
      metaDescription: 'Desc',
      author: 'Satva Organics',
      date: '2026-05-17',
      slug: 'hp-apple-farmer-success-satva-vermicompost',
      imageUrl: '/assets/blogs/example.webp',
    };
    const en = blogPostingSchema(post, false) as { mainEntityOfPage: { '@id': string } };
    const hi = blogPostingSchema(post, true) as { mainEntityOfPage: { '@id': string } };

    expect(en.mainEntityOfPage['@id']).toBe(
      `${SITE_URL}/blogs/hp-apple-farmer-success-satva-vermicompost/`,
    );
    expect(hi.mainEntityOfPage['@id']).toBe(
      `${SITE_URL}/hi/blogs/hp-apple-farmer-success-satva-vermicompost/`,
    );
  });
});
