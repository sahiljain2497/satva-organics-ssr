import appleOrchards from '../../locale/buyer-pages/apple-orchards.json';
import bulkVermicompost from '../../locale/buyer-pages/bulk-vermicompost.json';
import himachalPradesh from '../../locale/state-pages/himachal-pradesh.json';
import jammuKashmir from '../../locale/state-pages/jammu-kashmir.json';
import punjabHaryana from '../../locale/state-pages/punjab-haryana.json';
import uttarPradesh from '../../locale/state-pages/uttar-pradesh.json';

import { BLOGS_EN } from '../blogs/blogs-en.data';
import { BLOGS_HI } from '../blogs/blogs-hi.data';

type SeoBlock = { title: string; description: string };

const PAGES: Array<{ label: string; en: SeoBlock; hi: SeoBlock }> = [
  {
    label: 'bulk-vermicompost',
    en: bulkVermicompost.en.seo,
    hi: bulkVermicompost.hi.seo,
  },
  {
    label: 'punjab-haryana',
    en: punjabHaryana.en.seo,
    hi: punjabHaryana.hi.seo,
  },
  {
    label: 'uttar-pradesh',
    en: uttarPradesh.en.seo,
    hi: uttarPradesh.hi.seo,
  },
  {
    label: 'himachal-pradesh',
    en: himachalPradesh.en.seo,
    hi: himachalPradesh.hi.seo,
  },
  {
    label: 'jammu-kashmir',
    en: jammuKashmir.en.seo,
    hi: jammuKashmir.hi.seo,
  },
  {
    label: 'apple-orchards',
    en: appleOrchards.en.seo,
    hi: appleOrchards.hi.seo,
  },
];

function assertSeo(label: string, seo: SeoBlock): void {
  expect(seo.title.length, `${label} title length`).toBeGreaterThanOrEqual(35);
  expect(seo.title.length, `${label} title length`).toBeLessThanOrEqual(70);
  expect(seo.description.length, `${label} description length`).toBeGreaterThanOrEqual(110);
  expect(seo.description.length, `${label} description length`).toBeLessThanOrEqual(160);
}

describe('Search Console CTR copy (step 4)', () => {
  it('keeps rewritten titles and descriptions in healthy SERP lengths', () => {
    for (const page of PAGES) {
      assertSeo(`${page.label} en`, page.en);
      assertSeo(`${page.label} hi`, page.hi);
    }
  });

  it('puts Mohali / bulk / orchard buyer signals in the rewritten pages', () => {
    expect(bulkVermicompost.en.seo.title).toMatch(/50 kg/i);
    expect(bulkVermicompost.en.seo.description).toMatch(/Punjab/i);
    expect(punjabHaryana.en.seo.title).toMatch(/Mohali/);
    expect(punjabHaryana.en.seo.title).toMatch(/Chandigarh/);
    expect(punjabHaryana.en.heroLead).toMatch(/Tricity/);
    expect(uttarPradesh.en.seo.description).toMatch(/50 kg/);
    expect(himachalPradesh.en.seo.title).toMatch(/Apple/);
    expect(jammuKashmir.en.seo.title).toMatch(/Saffron/);
    expect(appleOrchards.en.seo.title).toMatch(/Pre-Bloom/);
    expect(punjabHaryana.hi.seo.title).toContain('सत्वा');
    expect(bulkVermicompost.hi.seo.title).toContain('सत्वा');
  });

  it('sharpens the HP apple blog for tonic vs vermicompost queries', () => {
    const en = BLOGS_EN.find((b) => b.slug === 'hp-apple-farmer-success-satva-vermicompost');
    const hi = BLOGS_HI.find((b) => b.slug === 'hp-apple-farmer-success-satva-vermicompost');
    expect(en?.title).toMatch(/Apple Tonic/i);
    expect(en?.metaDescription.length).toBeGreaterThanOrEqual(110);
    expect(en?.metaDescription.length).toBeLessThanOrEqual(160);
    expect(en?.content).toMatch(/apple tonic/i);
    expect(hi?.title).toMatch(/टॉनिक/);
    expect(hi?.content).toMatch(/टॉनिक/);
  });
});
