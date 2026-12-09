import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import App from './App.jsx';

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
const page = (n) => ({
  page: n, pages: 2, total: 13,
  results: [{ ...SHOT, id: 20 + n, name: `Scheda pagina ${n}` }],
});

const json = (status, body) => ({ ok: status < 400, status, json: async () => body });

// Fake API by URL; `overrides` replaces single answers.
function mockApi(overrides = {}) {
  const routes = {
    [`${API}/families`]: json(200, FAMILIES),
    [`${API}/shots`]: json(200, page(1)),
    [`${API}/shots?page=2`]: json(200, page(2)),
    [`${API}/shots?family=8&page=2`]: json(200, page(2)),
    [`${API}/shots/21`]: json(200, SHOT),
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

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('App', () => {
  test('home lists the families with their count, each linking to the filtered catalogue', async () => {
    mockApi();
    renderAt('/');

    const link = await screen.findByRole('link', { name: /Movimento/ });
    expect(link).toHaveAttribute('href', '/shots?family=8');
    expect(link).toHaveTextContent('1 inquadratura');
    expect(screen.getByRole('link', { name: /Inquadratura4 inquadrature/ })).toHaveAttribute('href', '/shots?family=6');
    expect(screen.getByRole('navigation', { name: 'Menu principale' })).toBeInTheDocument();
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
    expect(screen.getByRole('link', { name: 'Modifica' })).toHaveAttribute('href', '/shots/21/edit');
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

    await userEvent.click(await screen.findByRole('button', { name: 'Elimina' }));

    expect(window.confirm).toHaveBeenCalledWith('Eliminare «Primo piano» dall’atlante?');
    expect(fetchMock).not.toHaveBeenCalledWith(`${API}/shots/21`, { method: 'DELETE' });
  });

  test('confirmed delete sends DELETE and goes back to the catalogue with a toast', async () => {
    const fetchMock = mockApi();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderAt('/shots/21');

    await userEvent.click(await screen.findByRole('button', { name: 'Elimina' }));

    expect(fetchMock).toHaveBeenCalledWith(`${API}/shots/21`, { method: 'DELETE' });
    expect(await screen.findByText('Inquadratura eliminata')).toBeInTheDocument();
    await waitFor(() => expect(window.location.pathname).toBe('/shots'));
  });

  test('failed delete keeps the user on the detail page with an error toast', async () => {
    const fetchMock = mockApi();
    fetchMock.mockImplementation(async (url, options = {}) =>
      options.method === 'DELETE' ? json(500, { error: 'boom', status: 500 }) : json(200, url.endsWith('/families') ? FAMILIES : SHOT));
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderAt('/shots/21');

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

  test('unknown URLs render the 404 page and the menu marks no wrong item', async () => {
    mockApi();
    renderAt('/qualcosa/che/non/esiste');

    expect(screen.getByRole('heading', { name: 'Questa scena non è nel copione.' })).toBeInTheDocument();
    const menu = screen.getByRole('navigation', { name: 'Menu principale' });
    expect(within(menu).getByRole('link', { name: 'Catalogo' })).not.toHaveClass('is-active');
  });
});
