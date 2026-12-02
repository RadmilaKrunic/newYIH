import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { apartments, mapUrl, ZONES } from '../data/apartments.js';
import { photosFor } from '../data/photos.js';
import { whatsappUrl } from '../data/contact.js';
import AddressLink from './AddressLink.jsx';
import Gallery from './Gallery.jsx';
import { homeAnchor } from '../data/faq.js';
import { apartmentPath, langFromPath, localePath, slugFromPath } from '../i18n/paths.js';

const homes = apartments.map((a) => ({ ...a, photos: photosFor(a) }));

export default function Apartments() {
  const { t } = useTranslation();
  const [zone, setZone] = useState('all');
  const { pathname, hash, state } = useLocation();
  const navigate = useNavigate();
  const lang = langFromPath(pathname);

  // The open popup comes from the address (/appartamenti/<slug>/, /en/apartments/<slug>/),
  // so it can be shared, indexed, and closed with the browser's back button.
  const slug = slugFromPath(pathname);
  const opened = homes.find((h) => h.slug === slug);
  const linkTo = (h) => apartmentPath(lang, h.slug);
  const linkState = { fromList: true };

  // Closing returns to where the visitor was: back in history after clicking a card,
  // otherwise (a shared link, the FAQ) to the home page in place of the apartment's address.
  const close = () => {
    if (state?.fromList) navigate(-1);
    else navigate(localePath(lang), { replace: true });
  };

  // Old `/#casa-<id>` links move to the apartment's own address.
  useEffect(() => {
    const home = homes.find((h) => `#${homeAnchor(h.id)}` === hash);
    if (home) navigate(apartmentPath(lang, home.slug), { replace: true });
  }, [hash, lang, navigate]);

  const visible = zone === 'all' ? homes : homes.filter((h) => h.zone === zone);

  return (
    <section id="appartamenti" style={{ paddingTop: 25 }}>
      <div className="section-top">
        <div>
          <div className="eyebrow">{t('apartments.eyebrow')}</div>
          <h2>{t('apartments.title')}</h2>
        </div>
        <p>{t('apartments.tagline')}</p>
      </div>
      <div className="filters" aria-label={t('apartments.filterLabel')}>
        {['all', ...ZONES].map((z) => (
          <button key={z} type="button" className={zone === z ? 'active' : undefined} aria-pressed={zone === z} onClick={() => setZone(z)}>
            {z === 'all' ? t('apartments.all') : t(`apartments.zones.${z}`)}
          </button>
        ))}
      </div>
      <div className="grid" id="properties">
        {visible.map((h) => (
          <article key={h.id} id={homeAnchor(h.id)} className="card">
            {h.photos[0] && (
              <Link to={linkTo(h)} state={linkState} preventScrollReset className="photo-button" aria-label={t('apartments.openPhotos', { name: h.name })}>
                <img loading="lazy" src={h.photos[0].src} alt={t('apartments.coverAlt', { name: h.name })} />
              </Link>
            )}
            <div className="body">
              <div className="place">
                {t(`apartments.zones.${h.zone}`)} · {t('apartments.city')}
              </div>
              <h3>{h.name}</h3>
              <p>
                <AddressLink address={h.address} />
                <br />
                {t(`homes.${h.id}.description`)}
              </p>
              <div className="detail">{t(`homes.${h.id}.facts`)}</div>
              <a className="map-card-link" href={mapUrl(h.address)} target="_blank" rel="noopener noreferrer">
                {t('apartments.map')}
              </a>
              <Link to={linkTo(h)} state={linkState} preventScrollReset className="btn">
                {t('apartments.open')}
              </Link>
              <a href={whatsappUrl(t('apartments.askDetailsMessage', { name: h.name }))} target="_blank" rel="noopener noreferrer">
                {t('apartments.askDetails')}
              </a>
            </div>
          </article>
        ))}
      </div>
      <p className="notice">{t('apartments.notice')}</p>
      {opened && <Gallery key={opened.id} home={opened} onClose={close} />}
    </section>
  );
}
