import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { toast } from 'react-toastify';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import ShotForm from './ShotForm.jsx';
import { TEST_TOKEN, auth0Error, setAuth0 } from '../../test/auth0.js';

const API = 'http://localhost:3000';
const FAMILIES = [
  { id: 6, name: 'Inquadratura', color: '#e8b04a' },
  { id: 8, name: 'Movimento', color: '#6fc3a0' },
];
const SHOT = {
  id: 21, name: 'Primo piano', description: 'Il volto riempie il quadro.', emotion: 'Intimità',
  phoneTip: 'Avvicinati.', equipment: 'NONE', frame: '/frames/primo-piano.png',
  family: { id: 6, name: 'Inquadratura', color: '#e8b04a' },
};

const json = (status, body) => ({ ok: status < 400, status, json: async () => body });

// Fake API: GET answers from the fixtures, writes answer with `writeResponse`.
function mockApi(writeResponse) {
  return vi.fn(async (url, options = {}) => {
    if (!options.method || options.method === 'GET') {
      if (url === `${API}/families`) return json(200, FAMILIES);
      if (url === `${API}/shots/21`) return json(200, SHOT);
    }
    return writeResponse;
  });
}

function renderForm(updateId) {
  render(
    <MemoryRouter initialEntries={['/form']}>
      <Routes>
        <Route path="/form" element={<ShotForm updateId={updateId} />} />
        <Route path="/shots/:id" element={<p>Pagina di dettaglio</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

async function fillRequired(user) {
  await user.type(screen.getByLabelText('Nome'), 'Dolly zoom');
  await user.type(screen.getByLabelText('Descrizione'), 'La camera arretra mentre zooma.');
  await user.type(screen.getByLabelText('Emozione'), 'Vertigine');
  await user.type(screen.getByLabelText('Consiglio per il telefono'), 'Cammina indietro.');
}

describe('ShotForm', () => {
  beforeEach(() => vi.stubGlobal('fetch', mockApi(json(201, { id: 40 }))));
  afterEach(() => vi.unstubAllGlobals());

  test('fills the family select from the API, first family selected', async () => {
    renderForm();
    expect(await screen.findByRole('option', { name: 'Movimento' })).toBeInTheDocument();
    expect(screen.getByLabelText('Famiglia')).toHaveValue('6');
  });

  test('creates the shot with POST and opens its detail', async () => {
    const user = userEvent.setup();
    renderForm();
    await screen.findByRole('option', { name: 'Movimento' });
    await fillRequired(user);
    await user.type(screen.getByLabelText('Credito della foto'), 'Burst · StockSnap · CC0');
    await user.click(screen.getByRole('button', { name: 'Salva' }));

    expect(await screen.findByText('Pagina di dettaglio')).toBeInTheDocument();
    const [url, options] = fetch.mock.calls.find(([, opts]) => opts?.method === 'POST');
    expect(url).toBe(`${API}/shots`);
    expect(JSON.parse(options.body)).toMatchObject({ name: 'Dolly zoom', familyId: 6, frame: null, frameCredit: 'Burst · StockSnap · CC0' });
    expect(options.headers).toEqual({ 'Content-Type': 'application/json', Authorization: `Bearer ${TEST_TOKEN}` });
  });

  test('for a visitor the form makes no request and leads to the 404', async () => {
    setAuth0({ isAuthenticated: false });
    render(
      <MemoryRouter initialEntries={['/form']}>
        <Routes>
          <Route path="/form" element={<ShotForm updateId="21" />} />
          <Route path="/404" element={<p>Pagina 404</p>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Pagina 404')).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  test('when the session cannot give a token, nothing is sent and the user is asked to log in', async () => {
    setAuth0({ getAccessTokenSilently: vi.fn(async () => { throw auth0Error('login_required'); }) });
    const user = userEvent.setup();
    renderForm();
    await screen.findByRole('option', { name: 'Movimento' });
    await fillRequired(user);
    await user.click(screen.getByRole('button', { name: 'Salva' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/accedi di nuovo/i);
    expect(fetch.mock.calls.some(([, o]) => o?.method === 'POST')).toBe(false);
  });

  test('when Auth0 cannot be reached, the form says so instead of blaming the session', async () => {
    setAuth0({ getAccessTokenSilently: vi.fn(async () => { throw new TypeError('Failed to fetch'); }) });
    const user = userEvent.setup();
    renderForm();
    await screen.findByRole('option', { name: 'Movimento' });
    await fillRequired(user);
    await user.click(screen.getByRole('button', { name: 'Salva' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Qualcosa è andato storto');
    expect(alert).not.toHaveTextContent(/accedi di nuovo/i);
    expect(screen.getByRole('button', { name: 'Salva' })).toBeEnabled();
  });

  test('a 401 from the server asks to log in again', async () => {
    vi.stubGlobal('fetch', mockApi(json(401, { error: 'Unauthorized', status: 401 })));
    const user = userEvent.setup();
    renderForm();
    await screen.findByRole('option', { name: 'Movimento' });
    await fillRequired(user);
    await user.click(screen.getByRole('button', { name: 'Salva' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/accedi di nuovo/i);
  });

  test('shows the 409 error from the server and stays on the form', async () => {
    vi.stubGlobal('fetch', mockApi(json(409, { error: 'Shot name already exists', status: 409 })));
    const user = userEvent.setup();
    renderForm();
    await screen.findByRole('option', { name: 'Movimento' });
    await fillRequired(user);
    await user.click(screen.getByRole('button', { name: 'Salva' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Esiste già un’inquadratura con questo nome.');
    expect(screen.queryByText('Pagina di dettaglio')).not.toBeInTheDocument();
  });

  test('in edit mode pre-fills the fields and saves with PATCH', async () => {
    vi.stubGlobal('fetch', mockApi(json(200, { id: 21 })));
    const user = userEvent.setup();
    renderForm('21');
    expect(await screen.findByDisplayValue('Primo piano')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Salva' }));

    await waitFor(() => expect(fetch.mock.calls.some(([, o]) => o?.method === 'PATCH')).toBe(true));
    const [url] = fetch.mock.calls.find(([, opts]) => opts?.method === 'PATCH');
    expect(url).toBe(`${API}/shots/21`);
  });

  test('shows an error when the families cannot be loaded', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json(500, { error: 'Internal server error', status: 500 })));
    renderForm();

    expect(await screen.findByRole('alert')).toHaveTextContent('Impossibile caricare le famiglie');
  });

  test('in edit mode the form stays disabled until the shot has loaded', async () => {
    let releaseShot;
    vi.stubGlobal('fetch', vi.fn((url) => (url.endsWith('/families')
      ? Promise.resolve(json(200, FAMILIES))
      : new Promise((resolve) => { releaseShot = () => resolve(json(200, SHOT)); }))));
    renderForm('21');

    expect(screen.getByRole('button', { name: 'Salva' })).toBeDisabled();
    expect(screen.getByLabelText('Nome')).toBeDisabled();
    await waitFor(() => expect(releaseShot).toBeTypeOf('function'));
    releaseShot();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Salva' })).toBeEnabled());
  });
});

describe('ShotForm frame upload', () => {
  const png = () => new File(['png-bytes'], 'still.png', { type: 'image/png' });
  let frameResponse;

  // POST/PATCH save the shot; PUT /shots/:id/frame answers with `frameResponse`.
  function mockWrites() {
    return vi.fn(async (url, options = {}) => {
      if (!options.method || options.method === 'GET') {
        if (url === `${API}/families`) return json(200, FAMILIES);
        if (url === `${API}/shots/21`) return json(200, SHOT);
      }
      if (options.method === 'PUT') return frameResponse;
      return json(options.method === 'POST' ? 201 : 200, { id: options.method === 'POST' ? 40 : 21 });
    });
  }

  const putCall = () => fetch.mock.calls.find(([, opts]) => opts?.method === 'PUT');

  test('the upload carries the token too, without a Content-Type', async () => {
    const user = userEvent.setup();
    renderForm('21');
    await screen.findByRole('img', { name: 'Fotogramma: Primo piano' });
    await user.upload(screen.getByLabelText('Fotogramma'), png());
    await user.click(screen.getByRole('button', { name: 'Salva' }));

    await waitFor(() => expect(putCall()).toBeDefined());
    expect(putCall()[1].headers).toEqual({ Authorization: `Bearer ${TEST_TOKEN}` });
  });

  beforeEach(() => {
    frameResponse = json(200, { id: 40, frame: '/uploads/40-0123456789abcdef.png' });
    vi.stubGlobal('fetch', mockWrites());
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test('shows a preview of the chosen file', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.upload(screen.getByLabelText('Fotogramma'), png());

    expect(screen.getByRole('img', { name: 'Anteprima del fotogramma' })).toHaveAttribute('src', 'blob:preview');
  });

  test('after creating the shot uploads the file to its frame endpoint', async () => {
    const user = userEvent.setup();
    renderForm();
    await screen.findByRole('option', { name: 'Movimento' });
    await fillRequired(user);
    await user.upload(screen.getByLabelText('Fotogramma'), png());
    await user.click(screen.getByRole('button', { name: 'Salva' }));

    expect(await screen.findByText('Pagina di dettaglio')).toBeInTheDocument();
    const [url, options] = putCall();
    expect(url).toBe(`${API}/shots/40/frame`);
    expect(options.body).toBeInstanceOf(FormData);
    expect(options.body.get('frame').name).toBe('still.png');
  });

  test('refuses a file that is not an image before sending anything', async () => {
    const user = userEvent.setup({ applyAccept: false });
    renderForm();
    await user.upload(screen.getByLabelText('Fotogramma'), new File(['%PDF'], 'doc.pdf', { type: 'application/pdf' }));

    expect(screen.getByText('Il fotogramma deve essere un’immagine PNG, JPEG o WebP.')).toBeInTheDocument();
    expect(screen.getByLabelText('Fotogramma')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByRole('img', { name: 'Anteprima del fotogramma' })).not.toBeInTheDocument();
  });

  test('when the upload fails the shot is still saved and the user is told', async () => {
    frameResponse = json(400, { error: 'Frame must be a PNG, JPEG or WebP image', status: 400 });
    const toastError = vi.spyOn(toast, 'error');
    const user = userEvent.setup();
    renderForm();
    await screen.findByRole('option', { name: 'Movimento' });
    await fillRequired(user);
    await user.upload(screen.getByLabelText('Fotogramma'), png());
    await user.click(screen.getByRole('button', { name: 'Salva' }));

    expect(await screen.findByText('Pagina di dettaglio')).toBeInTheDocument();
    expect(toastError).toHaveBeenCalledWith(expect.stringMatching(/salvata.*fotogramma.*PNG, JPEG o WebP/s));
  });

  test('cancelling the choice drops the preview and releases its URL', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.upload(screen.getByLabelText('Fotogramma'), png());
    await user.click(screen.getByRole('button', { name: 'Annulla la scelta' }));

    expect(screen.queryByRole('img', { name: 'Anteprima del fotogramma' })).not.toBeInTheDocument();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview');
    expect(screen.getByLabelText('Fotogramma')).toHaveFocus();
  });

  test('in edit mode uploads the chosen file to the edited shot', async () => {
    const user = userEvent.setup();
    renderForm('21');
    await screen.findByRole('img', { name: 'Fotogramma: Primo piano' });
    await user.upload(screen.getByLabelText('Fotogramma'), png());
    await user.click(screen.getByRole('button', { name: 'Salva' }));

    await waitFor(() => expect(putCall()?.[0]).toBe(`${API}/shots/21/frame`));
  });

  test('without a file it never calls the frame endpoint', async () => {
    const user = userEvent.setup();
    renderForm();
    await screen.findByRole('option', { name: 'Movimento' });
    await fillRequired(user);
    await user.click(screen.getByRole('button', { name: 'Salva' }));

    expect(await screen.findByText('Pagina di dettaglio')).toBeInTheDocument();
    expect(putCall()).toBeUndefined();
  });

  test('in edit mode shows the current frame and can remove it', async () => {
    const user = userEvent.setup();
    renderForm('21');
    expect(await screen.findByRole('img', { name: 'Fotogramma: Primo piano' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Rimuovi il fotogramma' }));
    await user.click(screen.getByRole('button', { name: 'Salva' }));

    await waitFor(() => expect(fetch.mock.calls.some(([, o]) => o?.method === 'PATCH')).toBe(true));
    const [, options] = fetch.mock.calls.find(([, opts]) => opts?.method === 'PATCH');
    expect(JSON.parse(options.body).frame).toBeNull();
  });
});
