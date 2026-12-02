import { useEffect, useRef } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import Home from './pages/Home.jsx';
import Faq from './pages/Faq.jsx';
import Moments from './pages/Moments.jsx';
import { APARTMENTS_SEGMENT, langFromPath, MOMENTS_PAGE, pageFromPath, slugFromPath } from './i18n/paths.js';
import { apartmentBySlug } from './data/apartments.js';
import { homeAnchor } from './data/faq.js';
import { applySeo, seoFor } from './seo.js';

// Keeps the language, the <head> tags and the scroll position in step with the URL.
function RouteEffects() {
  const { pathname, hash } = useLocation();
  const { i18n } = useTranslation();
  const lang = langFromPath(pathname);
  const page = pageFromPath(pathname);
  const apartment = apartmentBySlug(slugFromPath(pathname));
  const apartmentRef = useRef(apartment);

  useEffect(() => {
    if (i18n.language !== lang) i18n.changeLanguage(lang);
    applySeo(seoFor(i18n.getFixedT(lang), lang, page, apartment));
  }, [i18n, lang, page, apartment]);

  // An apartment's address is the home page with its popup open, so opening or
  // closing a popup keeps the scroll position. Arriving on one from elsewhere
  // scrolls to its card, so closing the popup leaves the visitor at the list.
  const view = `${lang}:${page}`;
  useEffect(() => {
    apartmentRef.current = apartment;
  }, [apartment]);
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else if (apartmentRef.current) document.getElementById(homeAnchor(apartmentRef.current.id))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [view, hash]);

  return null;
}

export default function App() {
  return (
    <>
      <RouteEffects />
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/faq" element={<Faq />} />
          <Route path={`/${APARTMENTS_SEGMENT.it}/:slug`} element={<Home />} />
          <Route path="/en" element={<Home />} />
          <Route path={`/en/${APARTMENTS_SEGMENT.en}/:slug`} element={<Home />} />
          <Route path="/en/faq" element={<Faq />} />
          <Route path={`/${MOMENTS_PAGE}`} element={<Moments />} />
          <Route path={`/en/${MOMENTS_PAGE}`} element={<Moments />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
