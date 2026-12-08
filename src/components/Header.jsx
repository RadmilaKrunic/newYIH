import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import LanguageSwitcher from './LanguageSwitcher.jsx';
import { siteImage } from '../data/photos.js';
import { localePath, MOMENTS_PAGE } from '../i18n/paths.js';

export default function Header() {
  const { t, i18n } = useTranslation();
  const home = localePath(i18n.resolvedLanguage);
  const { pathname, hash } = useLocation();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef(null);

  // Close the mobile menu whenever the page or section changes (state adjusted during render).
  const where = pathname + hash;
  const [lastWhere, setLastWhere] = useState(where);
  if (where !== lastWhere) {
    setLastWhere(where);
    setOpen(false);
  }

  // Escape closes the menu and gives focus back to the button.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header>
      <Link to={home} aria-label={t('nav.home')}>
        <img src={siteImage('logo.png')} alt="Your Italian Holidays" width="240" height="128" />
      </Link>
      <div className="header-nav">
        <button
          ref={toggleRef}
          type="button"
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="site-nav"
          aria-label={open ? t('nav.menuClose') : t('nav.menuOpen')}
          onClick={() => setOpen((o) => !o)}
        >
          <span className="menu-icon" aria-hidden="true"><span /></span>
          <span className="menu-label" aria-hidden="true">{t('nav.menu')}</span>
        </button>
        <nav id="site-nav" className={open ? 'open' : undefined} onClick={(e) => e.target.closest('a') && close()}>
          <Link to={`${home}#appartamenti`}>{t('nav.apartments')}</Link>
          <Link to={`${home}#esperienze`}>{t('nav.services')}</Link>
          <Link to={localePath(i18n.resolvedLanguage, MOMENTS_PAGE)}>{t('moments.nav')}</Link>
          <Link to={`${home}#bruna`}>{t('nav.about')}</Link>
          <Link to={localePath(i18n.resolvedLanguage, 'faq')}>{t('nav.faq')}</Link>
        </nav>
        <LanguageSwitcher />
      </div>
    </header>
  );
}
