import { useTranslation } from 'react-i18next';
import { mapUrl } from '../data/apartments.js';

// An apartment's street address, linked to Google Maps in a new tab.
export default function AddressLink({ address }) {
  const { t } = useTranslation();
  return (
    <a className="address-link" href={mapUrl(address)} target="_blank" rel="noopener noreferrer" aria-label={t('apartments.addressLink', { address })}>
      {address}
    </a>
  );
}
