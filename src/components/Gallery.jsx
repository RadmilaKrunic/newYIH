import { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { mapEmbedUrl, mapUrl } from '../data/apartments.js';
import { whatsappUrl } from '../data/contact.js';
import AddressLink from './AddressLink.jsx';

function Photo({ photo, alt }) {
  if (!photo.crop) return <img loading="lazy" src={photo.src} alt={alt} />;
  return (
    <div className="photo-crop" style={{ aspectRatio: photo.crop.ratio }}>
      <img loading="lazy" src={photo.src} alt={alt} style={{ marginTop: photo.crop.offset }} />
    </div>
  );
}

export default function Gallery({ home, onClose }) {
  const { t, i18n } = useTranslation();
  const ref = useRef(null);
  const [showMap, setShowMap] = useState(false);
  const { id, name, address, photos } = home;
  // A home can carry its own translated headline and a full multi-paragraph text;
  // the rest fall back to the fixed title and the short card description.
  const title = i18n.exists(`homes.${id}.title`) ? t(`homes.${id}.title`) : home.title;
  const paragraphs = i18n.exists(`homes.${id}.paragraphs`) ? t(`homes.${id}.paragraphs`, { returnObjects: true }) : [t(`homes.${id}.description`)];

  // The dialog is rendered `open`, so an apartment's prerendered page shows its
  // details as plain HTML before any JavaScript runs. Here it becomes a real modal
  // (backdrop, focus, Esc); removing `open` first does not fire a close event.
  // No cleanup that closes the dialog: React's StrictMode runs effects twice in
  // development, and closing here fired onClose and shut the modal right after it opened.
  // Unmounting removes the dialog from the page, which closes it anyway.
  const modal = useRef(false);
  useLayoutEffect(() => {
    if (modal.current) return;
    modal.current = true;
    const dialog = ref.current;
    if (dialog.open) dialog.removeAttribute('open');
    dialog.showModal();
  }, []);

  return (
    <dialog ref={ref} open onClose={onClose} aria-labelledby="gallery-title">
      <button type="button" className="btn" onClick={() => ref.current.close()}>
        {t('apartments.close')}
      </button>
      <h2 id="gallery-title">{title}</h2>
      <p>
        <AddressLink address={address} /> · {t('apartments.city')}
      </p>
      <div className="property-facts">
        <div className="eyebrow">{t('apartments.detailEyebrow')}</div>
        <h3>{t('apartments.spaces')}</h3>
        <p>
          <AddressLink address={address} />
        </p>
        <p>
          <strong>{t(`homes.${id}.facts`)}</strong>
        </p>
        {/* A paragraph starting with "### " is a sub-heading inside the home's text. */}
        {paragraphs.map((p) => (p.startsWith('### ') ? <h4 key={p}>{p.slice(4)}</h4> : <p key={p}>{p}</p>))}
        {address.includes('Tritone') && <p className="access-note">{t('apartments.accessNote')}</p>}
        <div className="location-block">
          <h3>{t('apartments.where')}</h3>
          <p>
            {address} · {t('apartments.city')}
          </p>
          {!showMap && (
            <button type="button" className="btn" onClick={() => setShowMap(true)}>
              {t('apartments.showMap')}
            </button>
          )}
          <a className="map-link" href={mapUrl(address)} target="_blank" rel="noopener noreferrer">
            {t('apartments.openMaps')}
          </a>
          <div className="map-frame">
            {showMap && (
              <iframe
                title={t('apartments.mapTitle', { address })}
                src={mapEmbedUrl(address)}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            )}
          </div>
        </div>
        <h3>{t('apartments.tailored')}</h3>
        <p>{t('apartments.tailoredText')}</p>
        <a className="btn" href={whatsappUrl(t('apartments.proposalMessage', { name }))} target="_blank" rel="noopener noreferrer">
          {t('apartments.proposal')}
        </a>
      </div>
      <div className="gallery-photos">
        {photos.map((photo, i) => (
          <Photo key={photo.src} photo={photo} alt={t('apartments.photoAlt', { name: title, n: i + 1 })} />
        ))}
      </div>
    </dialog>
  );
}
