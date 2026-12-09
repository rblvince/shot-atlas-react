import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { API_URL } from '../../lib/api.js';
import { EMPTY_SHOT, EQUIPMENT, readJson, serverErrorMessage, shotToFields, toShotPayload } from '../../lib/shots.js';
import Alert from '../ui/Alert.jsx';

// Text fields with the same limits as parseShotBody in the backend.
const TEXT_INPUTS = [
  { name: 'name', label: 'Nome', maxLength: 80 },
  { name: 'emotion', label: 'Emozione', maxLength: 150 },
  { name: 'description', label: 'Descrizione', maxLength: 2000, rows: 5 },
  { name: 'phoneTip', label: 'Consiglio per il telefono', maxLength: 2000, rows: 3 },
];

// One form to create (POST) and edit (PATCH): with `updateId` it loads the shot and saves on it.
export default function ShotForm({ updateId }) {
  const navigate = useNavigate();
  const [fields, setFields] = useState(EMPTY_SHOT);
  const [families, setFamilies] = useState([]);
  const [error, setError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  // In edit mode the fields stay disabled until the shot arrives, so nothing typed gets overwritten.
  const [isShotLoaded, setIsShotLoaded] = useState(!updateId);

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

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setIsSaving(true);
    const url = updateId ? `${API_URL}/shots/${encodeURIComponent(updateId)}` : `${API_URL}/shots`;
    const method = updateId ? 'PATCH' : 'POST';
    try {
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(toShotPayload(fields)),
      });
      const data = await readJson(response);
      if (!response.ok) {
        setError(serverErrorMessage(data));
        return;
      }
      toast.success(updateId ? 'Inquadratura aggiornata' : 'Inquadratura aggiunta all’atlante');
      // Saved even if the body is unreadable: go to the shot when the id is known, else to the catalogue.
      navigate(data?.id ? `/shots/${data.id}` : '/shots');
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

      <div>
        <label htmlFor="frame" className="form-label slate-label">Fotogramma</label>
        <input id="frame" name="frame" maxLength={255} placeholder="/frames/nome-inquadratura.png" className="form-control" value={fields.frame} onChange={updateField} aria-describedby="frame-help" />
        <div id="frame-help" className="form-text">Facoltativo: senza fotogramma la scheda mostra un riquadro segnaposto.</div>
      </div>

      <div>
        <button type="submit" className="btn btn-warning" disabled={isSaving}>Salva</button>
      </div>
      </fieldset>
    </form>
  );
}
