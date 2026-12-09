import { Link } from 'react-router-dom';
import { equipmentLabel } from '../../lib/shots.js';
import DeleteShot from '../features/DeleteShot.jsx';

// What the viewfinder says about the shot in focus. `shot` may be the short entry of the ring
// (name, emotion, equipment): the description and the phone tip arrive with `detail`.
// The content is keyed, so each shot slides in; the page announces it from its own live region.
export default function ShotInfo({ shot, detail, familyName, number, isOwner }) {
  return (
    <section className="mirino-info">
      <div key={shot.id} className="mirino-info-take">
        <p className="mirino-slate">{familyName} · {number}</p>
        <h1 className="mirino-title">{shot.name}</h1>
        <p className="mirino-emotion">{shot.emotion}</p>
        {detail && (
          <div className="mirino-more">
            <p className="mirino-desc">{detail.description}</p>
            <p className="mirino-tip">
              <span className="mirino-tip-label">Con il telefono · {equipmentLabel(detail.equipment)}</span>
              {detail.phoneTip}
            </p>
            {detail.frameCredit && <p className="mirino-credit">Foto: {detail.frameCredit}</p>}
            {/* Only the owner sees the write buttons; the API refuses the others anyway. */}
            {isOwner && (
              <div className="mirino-actions" data-no-swipe>
                <Link to={`/shots/${detail.id}/edit`} className="btn btn-sm btn-outline-light">Modifica</Link>
                <DeleteShot id={detail.id} name={detail.name} />
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

// The home: no shot in focus yet, the title card of the atlas over the first still.
export function Intro({ total }) {
  return (
    <section className="mirino-info is-intro">
      <p className="mirino-slate">Atlante delle inquadrature{total > 0 && ` · ${total} inquadrature`}</p>
      <h1 className="mirino-title">Ogni inquadratura racconta un’emozione.</h1>
      <p className="mirino-emotion">
        Gira la ghiera, trascina la foto o usa le frecce ← → per mettere a fuoco un’inquadratura; ↑ ↓ cambia famiglia.
      </p>
    </section>
  );
}
