import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import App from './App.jsx';
import { TEST_TOKEN, auth0Error, auth0Session, setAuth0 } from './test/auth0.js';

// Integration tests: the whole app (router, layout, pages, useApi) against a fake API.
const API = 'http://localhost:3000';
const FAMILIES = [
  { id: 6, name: 'Inquadratura', color: '#e8b04a', _count: { shots: 4 } },
  { id: 8, name: 'Movimento', color: '#6fc3a0', _count: { shots: 1 } },
];
const SHOT = {
  id: 21, name: 'Primo piano', description: 'Il volto riempie il quadro.', emotion: 'Intimità',
  phoneTip: 'Avvicinati.', equipment: 'GIMBAL', frame: null,
  family: { id: 6, name: 'Inquadratura', color: '#e8b04a' },
};
// The stops of the viewfinder's ring: the short entries of /shots?family=…
const listEntry = ({ id, name, emotion, equipment, frame, family }) => ({ id, name, emotion, equipment, frame, family });
const RING = [listEntry(SHOT), { ...listEntry(SHOT), id: 22, name: 'Campo lungo', emotion: 'Solitudine' }];
const TRAVELLING = { ...listEntry(SHOT), id: 30, name: 'Carrellata', emotion: 'Scoperta', family: { id: 8, name: 'Movimento', color: '#6fc3a0' } };
const page = (n) => ({
  page: n, pages: 2, total: 13,
  results: [{ ...SHOT, id: 20 + n, name: `Scheda pagina ${n}` }],
});

const DELETE_REQUEST = { method: 'DELETE', headers: { Authorization: `Bearer ${TEST_TOKEN}` } };
const json = (status, body) => ({ ok: status < 400, status, json: async () => body });

// Fake API by URL; `overrides` replaces single answers.
function mockApi(overrides = {}) {
  const routes = {
    [`${API}/families`]: json(200, FAMILIES),
    [`${API}/shots`]: json(200, page(1)),
    [`${API}/shots?page=2`]: json(200, page(2)),
    [`${API}/shots?family=8&page=2`]: json(200, page(2)),
    [`${API}/shots?family=6&page=1`]: json(200, { page: 1, pages: 1, total: 2, results: RING }),
    [`${API}/shots?family=8&page=1`]: json(200, { page: 1, pages: 1, total: 1, results: [TRAVELLING] }),
    [`${API}/shots/21`]: json(200, SHOT),
    [`${API}/shots/22`]: json(200, { ...SHOT, ...RING[1] }),
    [`${API}/shots/30`]: json(200, { ...SHOT, ...TRAVELLING }),
    [`${API}/shots/999`]: json(404, { error: 'Shot not found', status: 404 }),
    ...overrides,
  };
  const fetchMock = vi.fn(async (url, options = {}) => {
    if (options.method === 'DELETE') return routes.DELETE ?? { ok: true, status: 204, json: async () => { throw new SyntaxError('no body'); } };
    if (url in routes) {
      const answer = routes[url];
      if (answer instanceof Error) throw answer;
      return answer;
    }
    return json(404, { error: 'Not found', status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderAt(path) {
  window.history.pushState({}, '', path);
  render(<App />);
}

// The owner's write actions live in the camera MENU: open it first, like on the real thing.
async function openOwnerMenu() {
  await userEvent.click(await screen.findByRole('button', { name: /^Menu/ }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('App', () => {
  test('the home is the viewfinder: title card, family dial and the ring of the first family', async () => {
    mockApi();
    renderAt('/');

    expect(await screen.findByRole('heading', { name: 'Ogni inquadratura racconta un’emozione.' })).toBeInTheDocument();
    expect(screen.getByText('Atlante delle inquadrature · 5 inquadrature')).toBeInTheDocument();
    const dial = screen.getByRole('navigation', { name: 'Famiglie di inquadrature' });
    expect(within(dial).getByRole('button', { name: 'Inquadratura' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(dial).getByRole('button', { name: 'Movimento' })).toHaveAttribute('aria-pressed', 'false');
    const ring = screen.getByRole('navigation', { name: 'Ghiera delle inquadrature' });
    expect(await within(ring).findByRole('button', { name: 'Campo lungo' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Menu principale' })).toBeInTheDocument();
  });

  test('from the home a stop of the ring opens its shot as a new page', async () => {
    mockApi();
    renderAt('/');
    const ring = screen.getByRole('navigation', { name: 'Ghiera delle inquadrature' });

    await userEvent.click(await within(ring).findByRole('button', { name: 'Campo lungo' }));

    expect(window.location.pathname).toBe('/shots/22');
    expect(await screen.findByRole('heading', { name: 'Campo lungo' })).toBeInTheDocument();
    expect(within(ring).getByRole('button', { name: 'Campo lungo' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('turning the ring changes shot and URL; the number follows', async () => {
    mockApi();
    renderAt('/shots/21');
    expect(await screen.findByText('Inquadratura · 01/02')).toBeInTheDocument();
    const ring = screen.getByRole('navigation', { name: 'Ghiera delle inquadrature' });

    await userEvent.click(within(ring).getByRole('button', { name: 'Campo lungo' }));

    expect(window.location.pathname).toBe('/shots/22');
    expect(await screen.findByRole('heading', { name: 'Campo lungo' })).toBeInTheDocument();
    expect(screen.getByText('Inquadratura · 02/02')).toBeInTheDocument();
  });

  test('the arrow keys turn the ring, and stop at its ends', async () => {
    mockApi();
    renderAt('/shots/21');
    await screen.findByText('Inquadratura · 01/02');

    await userEvent.keyboard('{ArrowRight}');
    expect(await screen.findByRole('heading', { name: 'Campo lungo' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/shots/22');

    await userEvent.keyboard('{ArrowRight}');
    expect(window.location.pathname).toBe('/shots/22');

    await userEvent.keyboard('{ArrowLeft}');
    expect(await screen.findByRole('heading', { name: 'Primo piano' })).toBeInTheDocument();
  });

  test('G toggles the contact sheet, and a held G does not flash it shut', async () => {
    mockApi();
    renderAt('/shots/21');
    await screen.findByRole('heading', { name: 'Primo piano' });

    fireEvent.keyDown(window, { key: 'g' });
    fireEvent.keyDown(window, { key: 'g', repeat: true });
    expect(await screen.findByRole('dialog', { name: /Provini/ })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'G', shiftKey: true });
    expect(screen.getByRole('dialog', { name: /Provini/ })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'g' });
    expect(screen.queryByRole('dialog', { name: /Provini/ })).not.toBeInTheDocument();
  });

  test('arrow keys do not turn the ring behind an open panel', async () => {
    mockApi();
    renderAt('/shots/21');
    await screen.findByRole('heading', { name: 'Primo piano' });

    fireEvent.keyDown(window, { key: 'g' });
    await screen.findByRole('dialog', { name: /Provini/ });
    fireEvent.keyDown(window, { key: 'ArrowRight' });

    expect(window.location.pathname).toBe('/shots/21');
  });

  test('G opens the contact sheet of the family; picking a frame focuses it', async () => {
    mockApi();
    renderAt('/shots/21');
    await screen.findByText('Inquadratura · 01/02');

    await userEvent.keyboard('g');
    const sheet = await screen.findByRole('dialog', { name: 'Provini · Inquadratura' });
    expect(within(sheet).getByRole('button', { name: /Primo piano/ })).toHaveAttribute('aria-current', 'true');
    await userEvent.click(within(sheet).getByRole('button', { name: /Campo lungo/ }));

    await waitFor(() => expect(window.location.pathname).toBe('/shots/22'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('Escape closes the contact sheet and gives focus back', async () => {
    mockApi();
    renderAt('/shots/21');
    const opener = await screen.findByRole('button', { name: 'Provini' });

    await userEvent.click(opener);
    expect(await screen.findByRole('dialog', { name: 'Provini · Inquadratura' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
    expect(window.location.pathname).toBe('/shots/21');
  });

  test('the contact sheet searches every family and picks across them', async () => {
    mockApi({ [`${API}/shots?q=carr`]: json(200, { page: 1, pages: 1, total: 1, results: [{ ...SHOT, ...TRAVELLING }] }) });
    renderAt('/shots/21');
    await screen.findByText('Inquadratura · 01/02');

    await userEvent.keyboard('g');
    const sheet = await screen.findByRole('dialog', { name: 'Provini · Inquadratura' });
    await userEvent.type(within(sheet).getByRole('searchbox', { name: /Cerca/ }), 'carr');
    const found = await within(sheet).findByRole('button', { name: /Carrellata/ });
    expect(within(sheet).queryByRole('button', { name: /Primo piano/ })).not.toBeInTheDocument();
    expect(found).toHaveTextContent('Movimento');
    await userEvent.click(found);

    await waitFor(() => expect(window.location.pathname).toBe('/shots/30'));
    expect(await screen.findByText('Movimento · 01/01')).toBeInTheDocument();
  });

  test('while the new words wait for their answer, the old results are not shown under them', async () => {
    mockApi({ [`${API}/shots?q=carr`]: json(200, { page: 1, pages: 1, total: 1, results: [{ ...SHOT, ...TRAVELLING }] }) });
    renderAt('/shots/21');
    await screen.findByText('Inquadratura · 01/02');

    await userEvent.keyboard('g');
    const sheet = await screen.findByRole('dialog', { name: 'Provini · Inquadratura' });
    const field = within(sheet).getByRole('searchbox', { name: /Cerca/ });
    await userEvent.type(field, 'carr');
    await within(sheet).findByRole('button', { name: /Carrellata/ });
    await userEvent.type(field, 'x');

    expect(within(sheet).queryByRole('button', { name: /Carrellata/ })).not.toBeInTheDocument();
    expect(within(sheet).getByRole('status')).toHaveTextContent('Cerco…');
  });

  test('a search with no match says so, and typing G in it does not close the sheet', async () => {
    mockApi({ [`${API}/shots?q=zzg`]: json(200, { page: 1, pages: 0, total: 0, results: [] }) });
    renderAt('/shots/21');
    await screen.findByText('Inquadratura · 01/02');

    await userEvent.keyboard('g');
    const sheet = await screen.findByRole('dialog', { name: 'Provini · Inquadratura' });
    await userEvent.type(within(sheet).getByRole('searchbox', { name: /Cerca/ }), 'zzg');

    expect(await within(sheet).findByText(/Nessuna inquadratura/)).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  test('a held arrow key does not race through the ring', async () => {
    mockApi();
    renderAt('/shots/21');
    await screen.findByText('Inquadratura · 01/02');

    fireEvent.keyDown(window, { key: 'ArrowRight', repeat: true });

    expect(window.location.pathname).toBe('/shots/21');
  });

  test('the shot in focus is announced once, with its name and emotion', async () => {
    mockApi();
    renderAt('/shots/21');

    expect(await screen.findByText('Primo piano, Inquadratura 01/02. Intimità')).toBeInTheDocument();
  });

  test('the family dial focuses the first shot of the chosen family', async () => {
    mockApi();
    renderAt('/shots/21');
    const dial = screen.getByRole('navigation', { name: 'Famiglie di inquadrature' });

    await userEvent.click(await within(dial).findByRole('button', { name: 'Movimento' }));

    expect(await screen.findByRole('heading', { name: 'Carrellata' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/shots/30');
    expect(within(dial).getByRole('button', { name: 'Movimento' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('arrow down turns the dial to the next family', async () => {
    mockApi();
    renderAt('/shots/21');
    await screen.findByText('Inquadratura · 01/02');

    await userEvent.keyboard('{ArrowDown}');

    expect(await screen.findByRole('heading', { name: 'Carrellata' })).toBeInTheDocument();
  });

  test('a number key jumps the dial straight to that family', async () => {
    mockApi();
    renderAt('/shots/21');
    await screen.findByText('Inquadratura · 01/02');

    await userEvent.keyboard('2');

    expect(await screen.findByRole('heading', { name: 'Carrellata' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/shots/30');
  });

  test('a keydown without a key (autofill, IME) is ignored, not thrown', async () => {
    mockApi();
    renderAt('/shots/21');
    await screen.findByText('Inquadratura · 01/02');
    const event = new Event('keydown', { cancelable: true });
    const errors = [];
    const onError = (e) => errors.push(e);
    window.addEventListener('error', onError);

    window.dispatchEvent(event);

    window.removeEventListener('error', onError);
    expect(errors).toHaveLength(0);
    expect(window.location.pathname).toBe('/shots/21');
  });

  test('a number key with no family behind it does nothing', async () => {
    mockApi();
    renderAt('/shots/21');
    await screen.findByText('Inquadratura · 01/02');

    await userEvent.keyboard('9');

    expect(window.location.pathname).toBe('/shots/21');
  });

  test('F turns the format to the next one, and round again', async () => {
    mockApi();
    renderAt('/');
    const formats = screen.getByRole('group', { name: 'Formato del quadro' });
    const pressed = () => within(formats).getAllByRole('button').find((b) => b.getAttribute('aria-pressed') === 'true').textContent;
    const order = ['2.39:1', '16:9', '9:16'];
    const start = order.indexOf(pressed());

    await userEvent.keyboard('f');
    expect(pressed()).toBe(order[(start + 1) % 3]);
    await userEvent.keyboard('f');
    await userEvent.keyboard('f');
    expect(pressed()).toBe(order[start]);
  });

  test('number keys and F stay still behind an open panel', async () => {
    mockApi();
    renderAt('/shots/21');
    await screen.findByText('Inquadratura · 01/02');
    const formats = screen.getByRole('group', { name: 'Formato del quadro' });
    const before = within(formats).getAllByRole('button').map((b) => b.getAttribute('aria-pressed')).join();

    await userEvent.keyboard('g');
    await screen.findByRole('dialog');
    await userEvent.keyboard('2f');

    expect(window.location.pathname).toBe('/shots/21');
    expect(within(formats).getAllByRole('button').map((b) => b.getAttribute('aria-pressed')).join()).toBe(before);
  });

  test('the format switch crops the viewfinder', async () => {
    mockApi();
    renderAt('/');
    const formats = screen.getByRole('group', { name: 'Formato del quadro' });

    await userEvent.click(within(formats).getByRole('button', { name: '2.39:1' }));

    expect(within(formats).getByRole('button', { name: '2.39:1' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(formats).getByRole('button', { name: '16:9' })).toHaveAttribute('aria-pressed', 'false');
  });

  test('catalogue reads filters and page from the URL and keeps them in the pagination links', async () => {
    const fetchMock = mockApi();
    renderAt('/shots?family=8&page=2&ignored=x');

    expect(await screen.findByRole('heading', { name: 'Movimento' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(`${API}/shots?family=8&page=2`);
    expect(await screen.findByRole('link', { name: /Scheda pagina 2/ })).toHaveAttribute('href', '/shots/22');
    expect(screen.getByText('Pagina 2 di 2')).toBeInTheDocument();
    // the API query drops unknown params; the link keeps the user's URL as it was
    expect(screen.getByRole('link', { name: '← Precedente' })).toHaveAttribute('href', '/shots?family=8&page=1&ignored=x');
    expect(screen.queryByRole('link', { name: 'Successiva →' })).not.toBeInTheDocument();
  });

  test('next page link loads the second page', async () => {
    mockApi();
    renderAt('/shots');

    await userEvent.click(await screen.findByRole('link', { name: 'Successiva →' }));

    expect(await screen.findByRole('link', { name: /Scheda pagina 2/ })).toBeInTheDocument();
    expect(window.location.search).toBe('?page=2');
  });

  test('catalogue shows a friendly alert when the server does not answer', async () => {
    mockApi({ [`${API}/shots`]: new TypeError('Failed to fetch') });
    renderAt('/shots');

    expect(await screen.findByRole('alert')).toHaveTextContent('Qualcosa è andato storto');
  });

  test('detail shows the shot, the placeholder frame and the edit link', async () => {
    mockApi();
    renderAt('/shots/21');

    expect(await screen.findByRole('heading', { name: 'Primo piano' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Fotogramma non ancora disponibile' })).toBeInTheDocument();
    expect(screen.getByText(/Gimbal/)).toBeInTheDocument();
    await openOwnerMenu();
    expect(screen.getByRole('link', { name: /Modifica/ })).toHaveAttribute('href', '/shots/21/edit');
  });

  test('a shot the API does not know leads to the 404 page', async () => {
    mockApi();
    renderAt('/shots/999');

    expect(await screen.findByRole('heading', { name: 'Questa scena non è nel copione.' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/404');
  });

  test('delete asks for confirmation and does nothing when cancelled', async () => {
    const fetchMock = mockApi();
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderAt('/shots/21');

    await openOwnerMenu();
    await userEvent.click(await screen.findByRole('button', { name: 'Elimina' }));

    expect(window.confirm).toHaveBeenCalledWith('Eliminare «Primo piano» dall’atlante?');
    expect(fetchMock).not.toHaveBeenCalledWith(`${API}/shots/21`, DELETE_REQUEST);
  });

  test('confirmed delete sends DELETE and goes back to the catalogue with a toast', async () => {
    const fetchMock = mockApi();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderAt('/shots/21');

    await openOwnerMenu();
    await userEvent.click(await screen.findByRole('button', { name: 'Elimina' }));

    expect(fetchMock).toHaveBeenCalledWith(`${API}/shots/21`, DELETE_REQUEST);
    expect(await screen.findByText('Inquadratura eliminata')).toBeInTheDocument();
    await waitFor(() => expect(window.location.pathname).toBe('/shots'));
  });

  test('failed delete keeps the user on the detail page with an error toast', async () => {
    const fetchMock = mockApi();
    fetchMock.mockImplementation(async (url, options = {}) =>
      options.method === 'DELETE' ? json(500, { error: 'boom', status: 500 }) : json(200, url.endsWith('/families') ? FAMILIES : SHOT));
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderAt('/shots/21');

    await openOwnerMenu();
    await userEvent.click(await screen.findByRole('button', { name: 'Elimina' }));

    expect(await screen.findByText('Eliminazione non riuscita')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/shots/21');
  });

  test('the id from the URL is encoded before it reaches the API path', async () => {
    const fetchMock = mockApi();
    renderAt('/shots/..%2Ffamilies');

    await waitFor(() => expect(window.location.pathname).toBe('/404'));
    expect(fetchMock).toHaveBeenCalledWith(`${API}/shots/..%2Ffamilies`);
  });

  test('a 404 with a non-JSON body still leads to the 404 page', async () => {
    mockApi({ [`${API}/shots/21`]: { ok: false, status: 404, json: async () => { throw new SyntaxError('html'); } } });
    renderAt('/shots/21');

    expect(await screen.findByRole('heading', { name: 'Questa scena non è nel copione.' })).toBeInTheDocument();
  });

  test('a server error on the detail page offers a way back to the catalogue', async () => {
    mockApi({ [`${API}/shots/21`]: json(500, { error: 'Internal server error', status: 500 }) });
    renderAt('/shots/21');

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Torna al catalogo' })).toHaveAttribute('href', '/shots');
  });

  test('invalid filters show the error with a link that clears them', async () => {
    mockApi({ [`${API}/shots?family=abc`]: json(400, { error: 'Invalid family', status: 400 }) });
    renderAt('/shots?family=abc');

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Rimuovi i filtri' })).toHaveAttribute('href', '/shots');
  });

  test('a malformed catalogue answer shows an error instead of breaking the page', async () => {
    mockApi({ [`${API}/shots`]: json(200, { unexpected: true }) });
    renderAt('/shots');

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tutte le inquadrature' })).toBeInTheDocument();
  });

  test('a malformed shot answer shows an error instead of breaking the page', async () => {
    mockApi({ [`${API}/shots/21`]: json(200, { id: 21 }) });
    renderAt('/shots/21');

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Torna al catalogo' })).toBeInTheDocument();
  });

  test('each page sets its own document title', async () => {
    mockApi();
    renderAt('/shots/21');

    await screen.findByRole('heading', { name: 'Primo piano' });
    await waitFor(() => expect(document.title).toBe('Primo piano · Atlante delle inquadrature'));
  });

  test('a double click on delete sends a single DELETE', async () => {
    const fetchMock = mockApi();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderAt('/shots/21');
    await openOwnerMenu();
    const button = await screen.findByRole('button', { name: 'Elimina' });

    await userEvent.dblClick(button);

    await screen.findByText('Inquadratura eliminata');
    const deletes = fetchMock.mock.calls.filter(([, options]) => options?.method === 'DELETE');
    expect(deletes).toHaveLength(1);
  });

  test('deleting a shot that is already gone counts as deleted', async () => {
    mockApi({ DELETE: json(404, { error: 'Shot not found', status: 404 }) });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderAt('/shots/21');

    await openOwnerMenu();
    await userEvent.click(await screen.findByRole('button', { name: 'Elimina' }));

    expect(await screen.findByText('Inquadratura eliminata')).toBeInTheDocument();
    await waitFor(() => expect(window.location.pathname).toBe('/shots'));
  });

  test('new and edit routes render the shared form', async () => {
    mockApi();
    renderAt('/shots/21/edit');

    expect(await screen.findByRole('heading', { name: 'Modifica l’inquadratura' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Nome')).toHaveValue('Primo piano'));
  });

  test('a visitor sees neither the write links nor the logout button', async () => {
    setAuth0({ isAuthenticated: false });
    mockApi();
    renderAt('/shots/21');

    expect(await screen.findByRole('heading', { name: 'Primo piano' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Menu/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Modifica' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Elimina' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nuova inquadratura' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Esci' })).not.toBeInTheDocument();
  });

  test('the owner sees the new-shot link and logs out back to the home', async () => {
    mockApi();
    renderAt('/');

    await openOwnerMenu();
    expect(screen.getByRole('link', { name: /Nuova inquadratura/ })).toHaveAttribute('href', '/shots/new');
    await userEvent.click(screen.getByRole('button', { name: 'Esci' }));

    expect(auth0Session().logout).toHaveBeenCalledWith({ logoutParams: { returnTo: window.location.origin } });
  });

  test('M opens the owner menu on the shot in focus; Escape closes it and gives focus back', async () => {
    mockApi();
    renderAt('/shots/21');
    await screen.findByRole('heading', { name: 'Primo piano' });

    fireEvent.keyDown(window, { key: 'm' });
    const menu = await screen.findByRole('dialog', { name: /Menu/ });
    expect(menu).toHaveTextContent('Primo piano');
    expect(screen.getByRole('link', { name: /Modifica/ })).toHaveFocus();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: /Menu/ })).not.toBeInTheDocument();
  });

  test('a visitor pressing M gets no menu', async () => {
    setAuth0({ isAuthenticated: false });
    mockApi();
    renderAt('/shots/21');
    await screen.findByRole('heading', { name: 'Primo piano' });

    fireEvent.keyDown(window, { key: 'm' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('the login page sends the visitor to Auth0', async () => {
    setAuth0({ isAuthenticated: false });
    mockApi();
    renderAt('/login');

    await userEvent.click(screen.getByRole('button', { name: 'Accedi' }));

    expect(auth0Session().loginWithRedirect).toHaveBeenCalled();
  });

  test('the login page tells the owner they are already in', () => {
    mockApi();
    renderAt('/login');

    expect(screen.getByText(/Ha già effettuato l’accesso/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Accedi' })).not.toBeInTheDocument();
  });

  test('the login page waits while Auth0 checks the session', () => {
    setAuth0({ isAuthenticated: false, isLoading: true });
    mockApi();
    renderAt('/login');

    expect(screen.getByRole('status')).toHaveTextContent('Caricamento');
    expect(screen.queryByRole('button', { name: 'Accedi' })).not.toBeInTheDocument();
  });

  test('delete without a usable session sends nothing and asks to log in again', async () => {
    setAuth0({ getAccessTokenSilently: vi.fn(async () => { throw auth0Error('login_required'); }) });
    const fetchMock = mockApi();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderAt('/shots/21');
    await openOwnerMenu();
    const button = await screen.findByRole('button', { name: 'Elimina' });

    await userEvent.click(button);

    expect(await screen.findByText(/accedi di nuovo/i)).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([, options]) => options?.method === 'DELETE')).toBe(false);
    expect(button).toBeEnabled();
  });

  test('a visitor who types the form URL lands on the 404 page', async () => {
    setAuth0({ isAuthenticated: false });
    mockApi();
    renderAt('/shots/new');

    expect(await screen.findByRole('heading', { name: 'Questa scena non è nel copione.' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/404');
  });

  test('while Auth0 is still checking the session the form waits instead of redirecting', () => {
    setAuth0({ isAuthenticated: false, isLoading: true });
    mockApi();
    renderAt('/shots/new');

    expect(window.location.pathname).toBe('/shots/new');
    expect(screen.queryByLabelText('Nome')).not.toBeInTheDocument();
  });

  test('delete with an expired session asks to log in again', async () => {
    mockApi({ DELETE: json(401, { error: 'Unauthorized', status: 401 }) });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderAt('/shots/21');

    await openOwnerMenu();
    await userEvent.click(await screen.findByRole('button', { name: 'Elimina' }));

    expect(await screen.findByText(/accedi di nuovo/i)).toBeInTheDocument();
    expect(window.location.pathname).toBe('/shots/21');
  });

  test('unknown URLs render the 404 page and the menu marks no wrong item', async () => {
    mockApi();
    renderAt('/qualcosa/che/non/esiste');

    expect(screen.getByRole('heading', { name: 'Questa scena non è nel copione.' })).toBeInTheDocument();
    const menu = screen.getByRole('navigation', { name: 'Menu principale' });
    expect(within(menu).getByRole('link', { name: 'Catalogo' })).not.toHaveClass('is-active');
  });

  test('the catalogue shows placeholder cards while the shots are on their way', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    renderAt('/shots');

    expect(screen.getByRole('status')).toHaveTextContent('Caricamento delle inquadrature');
    expect(screen.getAllByTestId('shot-skeleton').length).toBeGreaterThan(0);
  });

  test('when the server does not answer, "Riprova" asks again and shows the catalogue', async () => {
    mockApi({ [`${API}/shots`]: new TypeError('Failed to fetch') });
    renderAt('/shots');
    const retry = await screen.findByRole('button', { name: 'Riprova' });

    mockApi();
    await userEvent.click(retry);

    expect(await screen.findByText('Scheda pagina 1')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    // The button is gone: focus goes to the page heading, not back to the top of the document.
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });

  test('the home offers "Riprova" when the families do not load', async () => {
    mockApi({ [`${API}/families`]: new TypeError('Failed to fetch') });
    renderAt('/');
    const retry = await screen.findByRole('button', { name: 'Riprova' });

    mockApi();
    await userEvent.click(retry);

    expect(await screen.findByRole('button', { name: 'Movimento' })).toBeInTheDocument();
    expect(document.activeElement).toHaveClass('mirino-region');
  });

  test('the detail page offers "Riprova" next to the way back', async () => {
    mockApi({ [`${API}/shots/21`]: new TypeError('Failed to fetch') });
    renderAt('/shots/21');
    const retry = await screen.findByRole('button', { name: 'Riprova' });
    expect(screen.getByRole('link', { name: 'Torna al catalogo' })).toBeInTheDocument();

    mockApi();
    await userEvent.click(retry);

    expect(await screen.findByRole('heading', { name: 'Primo piano' })).toBeInTheDocument();
    expect(document.activeElement).toHaveClass('mirino-region');
  });

  test('the 404 page shows the out-of-focus frame', () => {
    mockApi();
    renderAt('/qualcosa');

    expect(screen.getByRole('img', { name: /fuori fuoco/i })).toBeInTheDocument();
  });
});
