// Everything search engines and link previews read: title, description,
// canonical URL, hreflang alternates, Open Graph and JSON-LD structured data.
// Used both by the prerender step (scripts/prerender.mjs) and in the browser.
import { apartments } from './data/apartments.js';
import { contact } from './data/contact.js';
import { photosFor, siteImage } from './data/photos.js';
import { LANGUAGES } from './i18n/index.js';
import { apartmentPath, DEFAULT_LANG, localePath, MOMENTS_PAGE } from './i18n/paths.js';
import { answerText } from './data/faq.js';

export const SITE_URL = (import.meta.env?.VITE_SITE_URL || 'https://www.youritalianholidays.com').replace(/\/+$/, '');

const absolute = (url) => (/^https?:\/\//.test(url) ? url : `${SITE_URL}${url.startsWith('/') ? '' : '/'}${url}`);

// The apartment's own headline, as shown in its popup.
const apartmentTitle = (t, a) => t(`homes.${a.id}.title`, { defaultValue: a.title }).replace(/\s+/g, ' ');

// A search-result description: the card text, cut at a word near 160 characters.
function shortDescription(text, max = 160) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:.–-]+$/, '')}…`;
}

function structuredData(t, lang, page, url, apartment) {
  const business = {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    '@id': `${SITE_URL}/#business`,
    name: 'Your Italian Holidays',
    description: t('meta.description'),
    url: absolute(localePath(lang)),
    logo: absolute(siteImage('logo.png')),
    image: absolute(siteImage('bruna-doppiopetto.png')),
    email: contact.email,
    telephone: contact.phone.replace(/\s+/g, ''),
    foundingDate: '2012',
    founder: { '@id': `${SITE_URL}/#founder`, '@type': 'Person', name: 'Brunilda', alternateName: 'Bruna' },
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Vicolo del Gallinaccio 7',
      addressLocality: 'Roma',
      postalCode: '00187',
      addressCountry: 'IT',
    },
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      opens: '09:00',
      closes: '16:00',
    },
    areaServed: { '@type': 'City', name: 'Roma' },
    availableLanguage: LANGUAGES.map((l) => l.name),
    sameAs: [contact.currentSite],
    containsPlace: apartments.map((a) => ({
      '@type': 'Apartment',
      name: a.title,
      url: absolute(apartmentPath(lang, a.slug)),
      description: t(`homes.${a.id}.description`),
      image: photosFor(a).slice(0, 3).map((p) => absolute(p.src)),
      address: { '@type': 'PostalAddress', streetAddress: a.address, addressLocality: 'Roma', addressCountry: 'IT' },
    })),
  };
  if (apartment) return [business, ...apartmentData(t, lang, apartment, url)];
  if (page === MOMENTS_PAGE) return [business, ...momentsData(t, url)];
  if (page !== 'faq') return [business];
  return [
    business,
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      url,
      mainEntity: t('faq.topics', { returnObjects: true }).flatMap((topic) => topic.items).map(({ q, a }) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: answerText(a) },
      })),
    },
  ];
}

// One apartment's page: the apartment itself and where it sits in the site.
function apartmentData(t, lang, a, url) {
  const guests = Number(t(`homes.${a.id}.facts`).match(/\d+/)?.[0]);
  const name = apartmentTitle(t, a);
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Apartment',
      '@id': `${url}#apartment`,
      name,
      description: t(`homes.${a.id}.description`),
      url,
      image: photosFor(a).map((p) => absolute(p.src)),
      address: {
        '@type': 'PostalAddress',
        streetAddress: a.address,
        addressLocality: 'Roma',
        addressRegion: 'RM',
        addressCountry: 'IT',
      },
      ...(guests ? { occupancy: { '@type': 'QuantitativeValue', maxValue: guests, unitText: 'guests' } } : {}),
      containedInPlace: { '@id': `${SITE_URL}/#business` },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Your Italian Holidays', item: absolute(localePath(lang)) },
        { '@type': 'ListItem', position: 2, name, item: url },
      ],
    },
  ];
}

// The weddings & special moments page: the service it offers and its visible FAQ.
function momentsData(t, url) {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: t('moments.meta.serviceName'),
      description: t('moments.meta.description'),
      url,
      serviceType: t('moments.meta.serviceTypes', { returnObjects: true }),
      areaServed: { '@type': 'City', name: 'Roma' },
      provider: [
        { '@id': `${SITE_URL}/#business` },
        {
          '@id': `${SITE_URL}/#founder`,
          '@type': 'Person',
          name: 'Brunilda',
          alternateName: 'Bruna',
          jobTitle: t('moments.bruna.role'),
          image: absolute(siteImage('bruna-doppiopetto.png')),
        },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      url,
      mainEntity: t('moments.faq.items', { returnObjects: true }).map(({ q, a }) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    },
  ];
}

// Pages aimed mainly at international visitors default to English for unmatched languages.
const X_DEFAULT_LANG = { [MOMENTS_PAGE]: 'en' };

const TITLES = {
  faq: ['meta.faqTitle', 'meta.faqDescription'],
  [MOMENTS_PAGE]: ['moments.meta.title', 'moments.meta.description'],
};

/**
 * All head data for one page in one language. `t` must be fixed to that language.
 * With `apartment` (an entry of data/apartments.js), the data is that apartment's own page.
 */
export function seoFor(t, lang, page = '', apartment = null) {
  if (apartment) return apartmentSeo(t, lang, apartment);
  const url = absolute(localePath(lang, page));
  const [titleKey, descriptionKey] = TITLES[page] ?? ['meta.title', 'meta.description'];
  const title = t(titleKey);
  const description = t(descriptionKey);
  return {
    lang,
    title,
    description,
    url,
    alternates: [
      ...LANGUAGES.map((l) => ({ hreflang: l.code, href: absolute(localePath(l.code, page)) })),
      { hreflang: 'x-default', href: absolute(localePath(X_DEFAULT_LANG[page] ?? DEFAULT_LANG, page)) },
    ],
    image: absolute(siteImage('bruna-doppiopetto.png')),
    ogLocale: t('meta.ogLocale'),
    jsonLd: structuredData(t, lang, page, url),
  };
}

function apartmentSeo(t, lang, a) {
  const url = absolute(apartmentPath(lang, a.slug));
  const cover = photosFor(a)[0];
  return {
    lang,
    title: `${apartmentTitle(t, a)} | Your Italian Holidays`,
    description: shortDescription(t(`homes.${a.id}.description`)),
    url,
    alternates: [
      ...LANGUAGES.map((l) => ({ hreflang: l.code, href: absolute(apartmentPath(l.code, a.slug)) })),
      { hreflang: 'x-default', href: absolute(apartmentPath(DEFAULT_LANG, a.slug)) },
    ],
    image: absolute(cover ? cover.src : siteImage('bruna-doppiopetto.png')),
    ogLocale: t('meta.ogLocale'),
    jsonLd: structuredData(t, lang, '', url, a),
  };
}

/** The head tags as plain objects, so the server and the browser build the same thing. */
export function headTags(seo) {
  return [
    { tag: 'meta', attrs: { name: 'description', content: seo.description } },
    { tag: 'link', attrs: { rel: 'canonical', href: seo.url } },
    ...seo.alternates.map((a) => ({ tag: 'link', attrs: { rel: 'alternate', hreflang: a.hreflang, href: a.href } })),
    { tag: 'meta', attrs: { property: 'og:type', content: 'website' } },
    { tag: 'meta', attrs: { property: 'og:site_name', content: 'Your Italian Holidays' } },
    { tag: 'meta', attrs: { property: 'og:title', content: seo.title } },
    { tag: 'meta', attrs: { property: 'og:description', content: seo.description } },
    { tag: 'meta', attrs: { property: 'og:url', content: seo.url } },
    { tag: 'meta', attrs: { property: 'og:image', content: seo.image } },
    { tag: 'meta', attrs: { property: 'og:locale', content: seo.ogLocale } },
    { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
    ...seo.jsonLd.map((data) => ({ tag: 'script', attrs: { type: 'application/ld+json' }, text: JSON.stringify(data) })),
  ];
}

const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const escapeText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** HTML for the prerendered <head>. Tags carry data-seo so the browser can replace them. */
export function headHtml(seo) {
  const tags = headTags(seo).map(({ tag, attrs, text }) => {
    const a = Object.entries(attrs).map(([k, v]) => ` ${k}="${escapeAttr(v)}"`).join('');
    if (tag === 'script') return `<script data-seo${a}>${text.replace(/</g, '\\u003c')}</script>`;
    return `<${tag} data-seo${a}>`;
  });
  return [`<title>${escapeText(seo.title)}</title>`, ...tags].join('\n    ');
}

/** Updates the live document head when the language or page changes in the browser. */
export function applySeo(seo, doc = document) {
  doc.documentElement.lang = seo.lang;
  doc.title = seo.title;
  doc.head.querySelectorAll('[data-seo]').forEach((el) => el.remove());
  for (const { tag, attrs, text } of headTags(seo)) {
    const el = doc.createElement(tag);
    el.setAttribute('data-seo', '');
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    if (text) el.textContent = text;
    doc.head.appendChild(el);
  }
}
