import { describe, expect, it } from 'vitest';
import i18n from '../i18n/index.js';
import { apartmentPath, langFromPath, localePath, pageFromPath, slugFromPath, translatePath } from '../i18n/paths.js';
import { apartmentBySlug, apartments } from '../data/apartments.js';
import { applySeo, headHtml, seoFor, SITE_URL } from '../seo.js';

describe('language URLs', () => {
  it('maps paths to language and page and back', () => {
    expect(langFromPath('/')).toBe('it');
    expect(langFromPath('/en/')).toBe('en');
    expect(langFromPath('/en/faq/')).toBe('en');
    expect(langFromPath('/enterprise')).toBe('it');
    expect(pageFromPath('/en/faq/')).toBe('faq');
    expect(pageFromPath('/faq')).toBe('faq');
    expect(pageFromPath('/en')).toBe('');
    expect(localePath('it')).toBe('/');
    expect(localePath('en', 'faq')).toBe('/en/faq/');
  });

  it('gives every apartment a unique address in each language', () => {
    expect(apartmentPath('it', 'noah')).toBe('/appartamenti/noah/');
    expect(apartmentPath('en', 'noah')).toBe('/en/apartments/noah/');
    expect(slugFromPath('/en/apartments/noah/')).toBe('noah');
    expect(slugFromPath('/appartamenti/noah')).toBe('noah');
    expect(slugFromPath('/en/appartamenti/noah/')).toBeNull();
    expect(slugFromPath('/apartments/noah/')).toBeNull();
    expect(slugFromPath('/en/faq/')).toBeNull();
    expect(pageFromPath('/en/apartments/noah/')).toBe('');
    expect(translatePath('/en/apartments/noah/', 'it')).toBe('/appartamenti/noah/');
    expect(translatePath('/en/faq/', 'it')).toBe('/faq/');
    const slugs = apartments.map((a) => a.slug);
    expect(new Set(slugs).size).toBe(apartments.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
});

describe('seoFor', () => {
  it('gives each language its own title, canonical URL and hreflang alternates', () => {
    const seo = seoFor(i18n.getFixedT('en'), 'en', 'faq');
    expect(seo.title).toBe('FAQ | Your Italian Holidays Rome');
    expect(seo.url).toBe(`${SITE_URL}/en/faq/`);
    expect(seo.alternates).toEqual([
      { hreflang: 'it', href: `${SITE_URL}/faq/` },
      { hreflang: 'en', href: `${SITE_URL}/en/faq/` },
      { hreflang: 'x-default', href: `${SITE_URL}/faq/` },
    ]);
  });

  it('describes the business, every apartment and the FAQ as structured data', () => {
    const [business, faq] = seoFor(i18n.getFixedT('it'), 'it', 'faq').jsonLd;
    expect(business['@type']).toBe('LodgingBusiness');
    expect(business.containsPlace).toHaveLength(12);
    expect(business.address.streetAddress).toBe('Vicolo del Gallinaccio 7');
    expect(faq['@type']).toBe('FAQPage');
    expect(faq.mainEntity).toHaveLength(19);
    expect(faq.mainEntity[0].acceptedAnswer.text).not.toContain('](home:');
    expect(faq.mainEntity[0].name).toBe('Siamo tre famiglie. Possiamo soggiornare nello stesso palazzo vicino a Fontana di Trevi?');
    expect(seoFor(i18n.getFixedT('it'), 'it', '').jsonLd).toHaveLength(1);
  });

  it('renders head HTML that is safe to inline', () => {
    const html = headHtml(seoFor(i18n.getFixedT('it'), 'it', ''));
    expect(html).toContain('<title>Your Italian Holidays | Appartamenti per vacanze nel centro di Roma</title>');
    expect(html).toContain(`<link data-seo rel="canonical" href="${SITE_URL}/">`);
    expect(html).not.toMatch(/<\/script>.*<\/script>.*<\/script>/s);
  });

  it('replaces the head tags in the browser without duplicating them', () => {
    applySeo(seoFor(i18n.getFixedT('it'), 'it', ''));
    applySeo(seoFor(i18n.getFixedT('en'), 'en', ''));
    expect(document.documentElement.lang).toBe('en');
    expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(document.querySelector('link[rel="canonical"]').href).toBe(`${SITE_URL}/en/`);
    expect(document.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1);
  });

  it('gives an apartment page its own title, description, canonical, hreflang and structured data', () => {
    const noah = apartmentBySlug('noah');
    const seo = seoFor(i18n.getFixedT('it'), 'it', '', noah);
    expect(seo.title).toBe('Appartamento Noah – A pochi passi da Fontana di Trevi | Your Italian Holidays');
    expect(seo.description.length).toBeLessThanOrEqual(160);
    expect(seo.url).toBe(`${SITE_URL}/appartamenti/noah/`);
    expect(seo.alternates).toEqual([
      { hreflang: 'it', href: `${SITE_URL}/appartamenti/noah/` },
      { hreflang: 'en', href: `${SITE_URL}/en/apartments/noah/` },
      { hreflang: 'x-default', href: `${SITE_URL}/appartamenti/noah/` },
    ]);
    const [business, apartment, breadcrumb] = seo.jsonLd;
    expect(business.containsPlace[0].url).toBe(`${SITE_URL}/appartamenti/noah/`);
    expect(apartment['@type']).toBe('Apartment');
    expect(apartment.url).toBe(seo.url);
    expect(apartment.address.streetAddress).toBe('Via del Tritone 53');
    expect(apartment.occupancy.maxValue).toBe(8);
    expect(apartment.image.length).toBeGreaterThan(0);
    expect(breadcrumb['@type']).toBe('BreadcrumbList');
    expect(seo.image).toBe(apartment.image[0]);
  });
});
