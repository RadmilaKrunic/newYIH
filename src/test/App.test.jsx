import { StrictMode, useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import i18n from '../i18n/index.js';
import App from '../App.jsx';
import { apartments } from '../data/apartments.js';
import { photosFor } from '../data/photos.js';
import { resetSiteConfig } from '../siteConfig.js';

// Shows the router's current path, and offers a browser-style Back button, to tests.
const router = {};
function RouterProbe() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    router.navigate = navigate;
  }, [navigate]);
  return <output data-testid="path">{pathname}</output>;
}
const currentPath = () => screen.getByTestId('path').textContent;

// StrictMode, as in src/main.jsx, so double-run effects behave as in development.
const renderApp = (path = '/') =>
  render(
    <StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <App />
        <RouterProbe />
      </MemoryRouter>
    </StrictMode>,
  );

describe('App', () => {
  it('switches between Italian and English through the URL', async () => {
    await i18n.changeLanguage('it');
    renderApp();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Ciao, sono Brunilda.');
    expect(screen.getByRole('link', { name: 'EN' })).toHaveAttribute('href', '/en/');
    fireEvent.click(screen.getByRole('link', { name: 'EN' }));
    expect(await screen.findByText("I'm Brunilda.", { exact: false })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en');
    expect(document.title).toBe('Your Italian Holidays | Holiday apartments in central Rome');
    expect(screen.getByRole('link', { name: 'IT' })).toHaveAttribute('href', '/');
  });

  it('lists every apartment and filters by zone', async () => {
    await i18n.changeLanguage('it');
    renderApp();
    const grid = document.getElementById('properties');
    expect(within(grid).getAllByRole('heading', { level: 3 })).toHaveLength(apartments.length);
    fireEvent.click(screen.getByRole('button', { name: 'Monti' }));
    expect(within(grid).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Domus Gabriella', 'Domus Maya']);
  });

  it('opens the apartment details with all photos and the map, and closes', async () => {
    await i18n.changeLanguage('it');
    renderApp();
    fireEvent.click(screen.getAllByRole('link', { name: 'Scopri la casa e tutte le foto ↗' })[0]);
    const dialog = document.querySelector('dialog');
    await new Promise((r) => setTimeout(r, 20));
    expect(document.querySelector('dialog')).toBe(dialog);
    expect(dialog.open).toBe(true);
    expect(within(dialog).getByRole('heading', { name: 'Appartamento Noah – A pochi passi da Fontana di Trevi' })).toBeInTheDocument();
    expect(within(dialog).getByText('Fino a 8 ospiti · 1° piano con ascensore')).toBeInTheDocument();
    expect(within(dialog).getByText(/cinque appartamenti nello stesso edificio/)).toBeInTheDocument();
    expect(within(dialog).queryByText(/segnalato un guasto/)).toBeNull();
    expect(within(dialog).getAllByRole('img', { name: /Appartamento Noah – A pochi passi da Fontana di Trevi — foto/ })).toHaveLength(photosFor(apartments[0]).length);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Mostra la mappa' }));
    expect(dialog.querySelector('iframe')).toHaveAttribute('src', expect.stringContaining('Via%20del%20Tritone%2053'));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Chiudi ✕' }));
    await waitFor(() => expect(document.querySelector('dialog')).toBeNull());
  });

  it('opens the details from the card photo too', async () => {
    await i18n.changeLanguage('it');
    renderApp();
    fireEvent.click(screen.getByRole('link', { name: 'Apri le foto di Chloè' }));
    await new Promise((r) => setTimeout(r, 20));
    expect(document.querySelector('dialog[open]')).not.toBeNull();
    expect(within(document.querySelector('dialog')).getByRole('heading', { name: 'Appartamento Chloè – A pochi passi da Fontana di Trevi' })).toBeInTheDocument();
  });

  it('shows sub-headings inside a home description', async () => {
    await i18n.changeLanguage('it');
    renderApp();
    fireEvent.click(screen.getByRole('link', { name: 'Apri le foto di Spagna Suite · Babuino 164' }));
    await new Promise((r) => setTimeout(r, 20));
    const dialog = document.querySelector('dialog');
    expect(within(dialog).getByRole('heading', { level: 4, name: 'Spazio, eleganza e comfort' })).toBeInTheDocument();
    expect(within(dialog).queryByText(/^### /)).toBeNull();
  });

  it('links each apartment address to Google Maps in a new tab', async () => {
    await i18n.changeLanguage('en');
    renderApp('/en/');
    const grid = document.getElementById('properties');
    const links = within(grid).getAllByRole('link', { name: /in Google Maps \(new tab\)$/ });
    expect(links).toHaveLength(apartments.length);
    expect(links[0]).toHaveTextContent('Via del Tritone 53');
    expect(links[0]).toHaveAttribute('href', expect.stringContaining('google.com/maps'));
    expect(links[0]).toHaveAttribute('target', '_blank');
  });

  it('builds the WhatsApp request in the current language', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    renderApp('/en/');
    await screen.findByText('Tell us about your', { exact: false });
    const form = document.getElementById('request');
    const [arrival, departure] = form.querySelectorAll('input[type="date"]');
    fireEvent.change(arrival, { target: { value: '2030-05-01' } });
    fireEvent.change(departure, { target: { value: '2030-05-04' } });
    fireEvent.change(within(form).getByLabelText('Your name'), { target: { value: 'Ana' } });
    fireEvent.submit(form);
    const url = decodeURIComponent(open.mock.calls[0][0]);
    expect(url).toContain("Hi, I'm Ana. I'd like availability from 1 May 2030 to 4 May 2030 for 2 guests. Area: Any area.");
    open.mockRestore();
  });

  it('puts every form field into the Italian WhatsApp message', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    renderApp('/');
    await screen.findByText('Raccontaci la tua', { exact: false });
    const form = document.getElementById('request');
    const [arrival, departure] = form.querySelectorAll('input[type="date"]');
    const [guests, zone] = form.querySelectorAll('select');
    fireEvent.change(arrival, { target: { value: '2030-12-10' } });
    fireEvent.change(departure, { target: { value: '2030-12-14' } });
    fireEvent.change(guests, { target: { value: '4' } });
    fireEvent.change(zone, { target: { value: 'monti' } });
    fireEvent.change(within(form).getByLabelText('Il tuo nome'), { target: { value: 'Anna' } });
    fireEvent.submit(form);
    const url = decodeURIComponent(open.mock.calls[0][0]);
    expect(url).toContain('Ciao, sono Anna. Vorrei disponibilità dal 10 dicembre 2030 al 14 dicembre 2030 per 4 ospiti. Zona: Monti.');
    open.mockRestore();
  });

  it('shows an image on every service card when site-config.json turns the drawings on', async () => {
    // Set the switch explicitly so the test passes whatever public/site-config.json says.
    resetSiteConfig();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, json: async () => ({ showServiceIllustrations: true }) });
    renderApp('/en/');
    await screen.findByText('Your holiday in Rome,', { exact: false });
    const cards = document.querySelectorAll('.services article');
    expect(cards).toHaveLength(8);
    await waitFor(() => expect(document.querySelectorAll('.services article img')).toHaveLength(8));
    fetchSpy.mockRestore();
    resetSiteConfig();
  });

  it('hides the service drawings, but not the luggage photo, when site-config.json turns them off', async () => {
    resetSiteConfig();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, json: async () => ({ showServiceIllustrations: false }) });
    renderApp('/en/');
    await screen.findByText('Your holiday in Rome,', { exact: false });
    await waitFor(() => expect(document.querySelectorAll('.services article img')).toHaveLength(1));
    expect(document.querySelectorAll('.services article')[2].querySelector('img')).not.toBeNull();
    expect(fetchSpy).toHaveBeenCalledWith('/site-config.json', { cache: 'no-store' });
    fetchSpy.mockRestore();
    resetSiteConfig();
  });

  it('renders the FAQ page', async () => {
    renderApp('/en/faq/');
    expect(await screen.findByRole('heading', { name: 'Frequently asked questions' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Apartments' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('heading', { name: 'Apartments', level: 2 })).toBeInTheDocument();
    expect(screen.queryByText('What time are check-in and check-out?')).toBeNull();
  });

  it('opens an answer below its question and switches topic from the folders', async () => {
    renderApp('/faq/');
    const question = await screen.findByRole('button', { name: 'Quale casa è comoda con un passeggino?' });
    const answer = screen.getByText(/in Via degli Ibernesi 7, è al piano terra/);
    expect(answer).not.toBeVisible();
    fireEvent.click(question);
    expect(question).toHaveAttribute('aria-expanded', 'true');
    expect(answer).toBeVisible();

    fireEvent.click(screen.getByRole('tab', { name: 'Arrivo e partenza' }));
    expect(screen.getByRole('tab', { name: 'Arrivo e partenza' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('button', { name: 'A che ora possiamo entrare e quando dobbiamo lasciare la casa?' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Quale casa è comoda con un passeggino?')).toBeNull();
  });

  it('links an apartment named in an answer to its details, and offers a contact link', async () => {
    renderApp('/en/faq/');
    fireEvent.click(await screen.findByRole('button', { name: /I use a wheelchair/ }));
    expect(screen.getAllByRole('link', { name: 'Ask us on WhatsApp ↗' })[0]).toHaveAttribute('href', expect.stringContaining('wa.me'));
    expect(screen.getByRole('link', { name: 'Noah' })).toHaveAttribute('href', '/en/apartments/noah/');
    fireEvent.click(screen.getByRole('link', { name: 'Noah' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(within(screen.getByRole('dialog')).getByRole('heading', { name: /Noah/ })).toBeInTheDocument();
  });

  it('gives each apartment its own address: a card click opens it, Back closes it', async () => {
    await i18n.changeLanguage('en');
    renderApp('/en/');
    const open = screen.getAllByRole('link', { name: 'See the home and all photos ↗' })[0];
    expect(open).toHaveAttribute('href', '/en/apartments/noah/');
    fireEvent.click(open);
    expect(currentPath()).toBe('/en/apartments/noah/');
    expect(await screen.findByRole('dialog')).toHaveAttribute('open');
    expect(document.title).toBe('Noah Apartment – Just Steps from the Trevi Fountain | Your Italian Holidays');
    expect(document.querySelector('link[rel="canonical"]').href).toBe('https://www.youritalianholidays.com/en/apartments/noah/');
    expect(screen.getByRole('link', { name: 'IT' })).toHaveAttribute('href', '/appartamenti/noah/');
    act(() => router.navigate(-1));
    expect(currentPath()).toBe('/en/');
    expect(document.querySelector('dialog')).toBeNull();
    expect(document.title).toBe('Your Italian Holidays | Holiday apartments in central Rome');
  });

  it('closing a popup opened from a card goes back to the list', async () => {
    await i18n.changeLanguage('it');
    renderApp('/');
    fireEvent.click(screen.getByRole('link', { name: 'Apri le foto di Chloè' }));
    expect(currentPath()).toBe('/appartamenti/chloe/');
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Chiudi ✕' }));
    await waitFor(() => expect(currentPath()).toBe('/'));
    expect(document.querySelector('dialog')).toBeNull();
  });

  it('opens the popup when an apartment address is loaded directly, and closes to the home page', async () => {
    renderApp('/appartamenti/domus-maya/');
    const dialog = await screen.findByRole('dialog');
    expect(dialog.open).toBe(true);
    expect(within(dialog).getByRole('heading', { level: 2 })).toHaveTextContent('Domus Maya');
    expect(document.documentElement.lang).toBe('it');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Chiudi ✕' }));
    await waitFor(() => expect(currentPath()).toBe('/'));
    expect(document.querySelector('dialog')).toBeNull();
  });

  it('moves old #casa- links to the apartment address', async () => {
    renderApp('/en/#casa-vatican');
    await waitFor(() => expect(currentPath()).toBe('/en/apartments/vaticano-prati/'));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('shows the home page without a popup for an unknown apartment', async () => {
    renderApp('/en/apartments/nope/');
    expect(await screen.findByText("I'm Brunilda.", { exact: false })).toBeInTheDocument();
    expect(document.querySelector('dialog')).toBeNull();
  });

  it('opens and closes the mobile menu', async () => {
    await i18n.changeLanguage('en');
    renderApp('/en/');
    const toggle = screen.getByRole('button', { name: 'Open menu' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', 'site-nav');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAccessibleName('Close menu');
    expect(document.getElementById('site-nav')).toHaveClass('open');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();
    fireEvent.click(toggle);
    fireEvent.click(within(document.getElementById('site-nav')).getByRole('link', { name: 'FAQ' }));
    expect(currentPath()).toBe('/en/faq/');
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute('aria-expanded', 'false');
  });
});
