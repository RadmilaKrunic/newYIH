// Server entry used only by scripts/prerender.mjs to turn each page into static HTML.
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import i18n from './i18n/index.js';
import App from './App.jsx';
import { apartmentPath, langFromPath, localePath, PAGES } from './i18n/paths.js';
import { apartments } from './data/apartments.js';
import { LANGUAGES } from './i18n/index.js';
import { headHtml, seoFor, SITE_URL } from './seo.js';

export const routes = LANGUAGES.flatMap(({ code }) => [
  ...PAGES.map((page) => ({ lang: code, page, path: localePath(code, page) })),
  // Each apartment's own address: the home page with that apartment's popup open.
  ...apartments.map((a) => ({ lang: code, page: '', apartmentId: a.id, path: apartmentPath(code, a.slug) })),
]);

export { SITE_URL, seoFor };

export async function render(path, page, apartmentId) {
  const lang = langFromPath(path);
  await i18n.changeLanguage(lang);
  const html = renderToString(
    <StaticRouter location={path}>
      <App />
    </StaticRouter>,
  );
  const seo = seoFor(i18n.getFixedT(lang), lang, page, apartments.find((a) => a.id === apartmentId));
  return { html, head: headHtml(seo), lang, seo };
}
