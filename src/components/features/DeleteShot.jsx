import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { API_URL } from '../../lib/api.js';
import { SESSION_ERROR } from '../../lib/shots.js';
import useAuthHeader from '../../hooks/useAuthHeader.js';

const UNAUTHORIZED = 401;
// HTTP status of a DELETE on a shot that no longer exists: the goal (shot gone) is reached anyway.
const ALREADY_GONE = 404;

// Delete button for the detail page: asks for confirmation, sends DELETE (no body), back to the catalogue.
export default function DeleteShot({ id, name }) {
  const navigate = useNavigate();
  const [isDeleting, setIsDeleting] = useState(false);
  const getAuthHeader = useAuthHeader();

  async function handleDelete(e) {
    e.preventDefault();
    if (isDeleting || !window.confirm(`Eliminare «${name}» dall’atlante?`)) return;
    setIsDeleting(true);
    try {
      const authHeader = await getAuthHeader();
      if (!authHeader) {
        toast.error(SESSION_ERROR);
        setIsDeleting(false);
        return;
      }
      const response = await fetch(`${API_URL}/shots/${encodeURIComponent(id)}`, { method: 'DELETE', headers: authHeader });
      if (!response.ok && response.status !== ALREADY_GONE) {
        toast.error(response.status === UNAUTHORIZED ? SESSION_ERROR : 'Eliminazione non riuscita');
        setIsDeleting(false);
        return;
      }
      toast.success('Inquadratura eliminata');
      navigate('/shots');
    } catch {
      toast.error('Il server non risponde. Riprova più tardi.');
      setIsDeleting(false);
    }
  }

  return (
    <form onSubmit={handleDelete}>
      <button type="submit" className="btn btn-outline-danger" disabled={isDeleting}>Elimina</button>
    </form>
  );
}
