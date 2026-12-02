// Each language has its own URL so search engines can index both:
//   Italian (default): /        /faq/
//   English:           /en/     /en/faq/
// The weddings & special moments page uses the same English slug in both languages:
//   /intimate-weddings-rome/ and /en/intimate-weddings-rome/
// Each apartment has its own address in each language; it shows the home page with that apartment's popup open:
//   /appartamenti/<slug>/ and /en/apartments/<slug>/
// Trailing slashes match the prerendered folders (faq/index.html), so hosts serve them without a redirect.
export const DEFAULT_LANG = 'it';
export const MOMENTS_PAGE = 'intimate-weddings-rome';
export const PAGES = ['', 'faq', MOMENTS_PAGE];

export const langFromPath = (pathname = '/') =>
  pathname === '/en' || pathname.startsWith('/en/') ? 'en' : DEFAULT_LANG;

export const pageFromPath = (pathname = '/') => {
  const rest = pathname.replace(/^\/en(\/|$)/, '/').replace(/^\/+|\/+$/g, '');
  return PAGES.includes(rest) ? rest : '';
};

export const localePath = (lang, page = '') => {
  const prefix = lang === DEFAULT_LANG ? '/' : `/${lang}/`;
  return page ? `${prefix}${page}/` : prefix;
};

export const APARTMENTS_SEGMENT = { it: 'appartamenti', en: 'apartments' };

export const apartmentPath = (lang, slug) => `${localePath(lang)}${APARTMENTS_SEGMENT[lang]}/${slug}/`;

/** The apartment slug in an apartment address, or null on any other page. */
export const slugFromPath = (pathname = '/') => {
  const lang = langFromPath(pathname);
  const rest = pathname.replace(/^\/en(\/|$)/, '/').replace(/^\/+|\/+$/g, '');
  const [segment, slug, ...extra] = rest.split('/');
  return segment === APARTMENTS_SEGMENT[lang] && slug && !extra.length ? slug : null;
};

/** The same page (or apartment) in another language, for the language switcher. */
export const translatePath = (pathname, lang) => {
  const slug = slugFromPath(pathname);
  return slug ? apartmentPath(lang, slug) : localePath(lang, pageFromPath(pathname));
};
