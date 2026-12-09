import { useRef } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import useApi from '../hooks/useApi.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import { equipmentLabel, serverErrorMessage } from '../lib/shots.js';
import Viewfinder from '../components/features/Viewfinder.jsx';
import DeleteShot from '../components/features/DeleteShot.jsx';
import RetryAlert from '../components/ui/RetryAlert.jsx';
import { ShotDetailSkeleton } from '../components/ui/Skeletons.jsx';
import LoadingStatus from '../components/ui/LoadingStatus.jsx';

// Detail of one shot. A 404 (or a 400 for an id like "abc") from the API leads to the frontend 404.
export default function ShotDetailPage() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth0();
  const { data: answer, error: requestError, status, isLoading, reload } = useApi(`/shots/${encodeURIComponent(id)}`);
  // Never trust the shape of an external answer: a shot without its family is an error, not a crash.
  const isShotShaped = answer === null || typeof answer.family?.id === 'number';
  const shot = isShotShaped ? answer : null;
  const error = requestError ?? (isShotShaped ? null : serverErrorMessage(null));
  useDocumentTitle(shot?.name);
  // No heading survives a failed load here: the whole region takes the focus after "Riprova".
  const regionRef = useRef(null);
  function retry() {
    reload();
    regionRef.current?.focus();
  }

  if (status === 404 || status === 400) return <Navigate to="/404" replace />;

  return (
    <div ref={regionRef} tabIndex={-1} className="page-region">
      <LoadingStatus isLoading={isLoading}>Caricamento dell’inquadratura…</LoadingStatus>
      {isLoading && shot === null && <ShotDetailSkeleton />}
      {error && (
        <>
          <RetryAlert onRetry={retry}>{error}</RetryAlert>
          <Link to="/shots" className="btn btn-outline-light">Torna al catalogo</Link>
        </>
      )}
      {shot !== null && (
        <article className="shot-detail" style={{ '--family': shot.family.color }}>
          <Viewfinder frame={shot.frame} name={shot.name} credit={shot.frameCredit} />
          <div className="shot-detail-body">
            <Link to={`/shots?family=${shot.family.id}`} className="slate-label family-tag">{shot.family.name}</Link>
            <h1 className="shot-detail-title">{shot.name}</h1>
            <p className="shot-detail-emotion">{shot.emotion}</p>
            <p>{shot.description}</p>

            <aside className="phone-tip">
              <p className="slate-label">Con il telefono · {equipmentLabel(shot.equipment)}</p>
              <p className="mb-0">{shot.phoneTip}</p>
            </aside>

            {/* Only the owner sees the write buttons; the API refuses the others anyway. */}
            {isAuthenticated && (
              <div className="d-flex gap-2 mt-4">
                <Link to={`/shots/${shot.id}/edit`} className="btn btn-outline-light">Modifica</Link>
                <DeleteShot id={shot.id} name={shot.name} />
              </div>
            )}
          </div>
        </article>
      )}
    </div>
  );
}
