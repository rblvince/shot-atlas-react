import { useEffect, useRef, useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { API_URL } from '../../lib/api.js';
import {
  EMPTY_SHOT, EQUIPMENT, FRAME_TYPES, SESSION_ERROR, checkFrameFile, readJson, serverErrorMessage, shotToFields, toShotPayload,
} from '../../lib/shots.js';
import useAuthHeader from '../../hooks/useAuthHeader.js';
import Loader from '../ui/Loader.jsx';
import Alert from '../ui/Alert.jsx';
import ShotFrame from './ShotFrame.jsx';

// Sends the chosen file to PUT /shots/:id/frame. Returns null when it worked, else a message for the user.
// No Content-Type: the browser writes it for FormData, with the boundary between the parts.
async function uploadShotFrame(id, file, authHeader) {
  const body = new FormData();
  body.append('frame', file);
  try {
    const response = await fetch(`${API_URL}/shots/${encodeURIComponent(id)}/frame`, { method: 'PUT', headers: authHeader, body });
    return response.ok ? null : serverErrorMessage(await readJson(response));
  } catch {
    return serverErrorMessage(null);
  }
}

// Text fields with the same limits as parseShotBody in the backend.
const TEXT_INPUTS = [
  { name: 'name', label: 'Nome', maxLength: 80 },
  { name: 'emotion', label: 'Emozione', maxLength: 150 },
  { name: 'description', label: 'Descrizione', maxLength: 2000, rows: 5 },
  { name: 'phoneTip', label: 'Consiglio per il telefono', maxLength: 2000, rows: 3 },
];

// Hiding the links is not enough: whoever types /shots/new by hand without a session gets the 404.
// Auth0 reads the session asynchronously, so the check waits until it has finished. The form itself
// mounts only for the owner: a visitor triggers no request at all.
export default function ShotForm({ updateId }) {
  const navigate = useNavigate();
  const { isLoading: isCheckingSession, isAuthenticated } = useAuth0();

  useEffect(() => {
    if (!isCheckingSession && !isAuthenticated) navigate('/404', { replace: true });
  }, [isCheckingSession, isAuthenticated, navigate]);

  if (isCheckingSession) return <Loader />;
  if (!isAuthenticated) return null;
  return <ShotFormFields updateId={updateId} />;
}

// One form to create (POST) and edit (PATCH): with `updateId` it loads the shot and saves on it.
function ShotFormFields({ updateId }) {
  const navigate = useNavigate();
  const getAuthHeader = useAuthHeader();
  const [fields, setFields] = useState(EMPTY_SHOT);
  const [families, setFamilies] = useState([]);
  const [error, setError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  // In edit mode the fields stay disabled until the shot arrives, so nothing typed gets overwritten.
  const [isShotLoaded, setIsShotLoaded] = useState(!updateId);
  // The file picked for upload with its preview URL, and the reason a file was refused.
  const [chosenFrame, setChosenFrame] = useState(null);
  const [fileError, setFileError] = useState(null);
  const fileInput = useRef(null);
  const previewUrl = chosenFrame?.url ?? null;

  // The preview is a browser object URL: released when another file replaces it or the form closes.
  useEffect(() => () => {
    if (chosenFrame) URL.revokeObjectURL(chosenFrame.url);
  }, [chosenFrame]);

  // Families for the select; the first one is the default only if the field is still empty.
  useEffect(() => {
    let ignore = false;
    async function fetchFamilies() {
      try {
        const response = await fetch(`${API_URL}/families`);
        const data = await readJson(response);
        if (ignore) return;
        if (!response.ok || !Array.isArray(data)) {
          setError('Impossibile caricare le famiglie. Riprova più tardi.');
          return;
        }
        setFamilies(data);
        if (data.length > 0) {
          setFields((current) => (current.familyId === '' ? { ...current, familyId: data[0].id } : current));
        }
      } catch {
        if (!ignore) setError('Impossibile caricare le famiglie. Riprova più tardi.');
      }
    }
    fetchFamilies();
    return () => { ignore = true; };
  }, []);

  // Edit mode: pick the form fields from the shot (never the whole response).
  useEffect(() => {
    if (!updateId) return undefined;
    let ignore = false;
    async function fetchShot() {
      try {
        const response = await fetch(`${API_URL}/shots/${encodeURIComponent(updateId)}`);
        const data = await readJson(response);
        if (ignore) return; // the user already left this page: no late redirect
        if (response.status === 404 || response.status === 400) {
          navigate('/404', { replace: true });
          return;
        }
        if (!response.ok || data === null) {
          setError(serverErrorMessage(data));
          return;
        }
        setFields(shotToFields(data));
        setIsShotLoaded(true);
      } catch {
        if (!ignore) setError('Impossibile caricare l’inquadratura. Riprova più tardi.');
      }
    }
    fetchShot();
    return () => { ignore = true; };
  }, [updateId, navigate]);

  function updateField(e) {
    const { name, value } = e.target;
    setFields((current) => ({ ...current, [name]: value }));
  }

  // The buttons below unmount once clicked: focus goes back to the file input, not to <body>.
  function clearFrameFile() {
    setChosenFrame(null);
    if (fileInput.current) {
      fileInput.current.value = '';
      fileInput.current.focus();
    }
  }

  // A refused file leaves any valid choice in place: only the error appears.
  function handleFileChange(e) {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    const problem = checkFrameFile(file);
    setFileError(problem);
    if (problem) {
      // The input must keep showing the file that is actually chosen (or none).
      if (!chosenFrame) e.target.value = '';
      return;
    }
    setChosenFrame({ file, url: URL.createObjectURL(file) });
  }

  function removeCurrentFrame() {
    setFields((current) => ({ ...current, frame: '' }));
    fileInput.current?.focus();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setIsSaving(true);
    const url = updateId ? `${API_URL}/shots/${encodeURIComponent(updateId)}` : `${API_URL}/shots`;
    const method = updateId ? 'PATCH' : 'POST';
    try {
      const authHeader = await getAuthHeader();
      if (!authHeader) {
        setError(SESSION_ERROR);
        return;
      }
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...authHeader },
        body: JSON.stringify(toShotPayload(fields)),
      });
      const data = await readJson(response);
      if (!response.ok) {
        setError(serverErrorMessage(data));
        return;
      }
      // The shot is saved: a failed upload must not hide that, so it is reported after the save.
      const savedId = data?.id ?? updateId;
      let uploadError = null;
      if (chosenFrame) {
        uploadError = savedId
          ? await uploadShotFrame(savedId, chosenFrame.file, authHeader)
          : 'la risposta del server non indica l’inquadratura. Aggiungilo modificandola.';
      }
      if (uploadError) toast.error(`Inquadratura salvata, ma il fotogramma non è stato caricato: ${uploadError}`);
      else toast.success(updateId ? 'Inquadratura aggiornata' : 'Inquadratura aggiunta all’atlante');
      // Saved even if the body is unreadable: go to the shot when the id is known, else to the catalogue.
      navigate(savedId ? `/shots/${savedId}` : '/shots');
    } catch {
      setError(serverErrorMessage(null));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="shot-form vstack gap-3">
      {error && <Alert type="danger">{error}</Alert>}

      <fieldset disabled={!isShotLoaded} aria-busy={!isShotLoaded} className="vstack gap-3 border-0 p-0 m-0">
      {TEXT_INPUTS.map(({ name, label, maxLength, rows }) => (
        <div key={name}>
          <label htmlFor={name} className="form-label slate-label">{label}</label>
          {rows ? (
            <textarea id={name} name={name} rows={rows} maxLength={maxLength} required className="form-control" value={fields[name]} onChange={updateField} />
          ) : (
            <input id={name} name={name} maxLength={maxLength} required className="form-control" value={fields[name]} onChange={updateField} />
          )}
        </div>
      ))}

      <div className="row g-3">
        <div className="col-sm-6">
          <label htmlFor="familyId" className="form-label slate-label">Famiglia</label>
          <select id="familyId" name="familyId" className="form-select" value={fields.familyId} onChange={updateField}>
            {families.map((family) => (
              <option key={family.id} value={family.id}>{family.name}</option>
            ))}
          </select>
        </div>
        <div className="col-sm-6">
          <label htmlFor="equipment" className="form-label slate-label">Attrezzatura</label>
          <select id="equipment" name="equipment" className="form-select" value={fields.equipment} onChange={updateField}>
            {EQUIPMENT.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="frame-field">
        <label htmlFor="frame" className="form-label slate-label">Fotogramma</label>
        {previewUrl && (
          <img className="shot-frame frame-photo" src={previewUrl} alt="Anteprima del fotogramma" width={640} height={360} />
        )}
        {!previewUrl && fields.frame && <ShotFrame frame={fields.frame} name={fields.name} />}
        <input
          ref={fileInput}
          type="file"
          id="frame"
          accept={FRAME_TYPES.join(',')}
          className={`form-control${fileError ? ' is-invalid' : ''}`}
          onChange={handleFileChange}
          aria-describedby={fileError ? 'frame-error frame-help' : 'frame-help'}
          aria-invalid={fileError ? true : undefined}
        />
        {fileError && <div id="frame-error" className="invalid-feedback" role="alert">{fileError}</div>}
        <div id="frame-help" className="form-text">
          Facoltativo: PNG, JPEG o WebP fino a 2 MB. Senza fotogramma la scheda mostra un riquadro segnaposto.
        </div>
        {previewUrl && (
          <button type="button" className="btn btn-link btn-sm px-0 frame-action" onClick={clearFrameFile}>Annulla la scelta</button>
        )}
        {!previewUrl && fields.frame && (
          <button type="button" className="btn btn-link btn-sm px-0 frame-action" onClick={removeCurrentFrame}>Rimuovi il fotogramma</button>
        )}
      </div>

      <div>
        <label htmlFor="frameCredit" className="form-label slate-label">Credito della foto</label>
        <input id="frameCredit" name="frameCredit" maxLength={255} className="form-control" value={fields.frameCredit} onChange={updateField} aria-describedby="frameCredit-help" />
        <div id="frameCredit-help" className="form-text">Facoltativo: autore, fonte e licenza, per esempio «Nome · StockSnap · CC0».</div>
      </div>

      <div>
        <button type="submit" className="btn btn-warning" disabled={isSaving}>Salva</button>
      </div>
      </fieldset>
    </form>
  );
}
