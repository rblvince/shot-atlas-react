import { Link } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import useModalSheet from '../../hooks/useModalSheet.js';
import DeleteShot from '../features/DeleteShot.jsx';

const TITLE_ID = 'mirino-menu-title';

// The owner's camera MENU: the write actions on the shot in focus, a new shot, and log out.
// Slides in from the right like a camera's settings page; the API checks the token anyway.
export default function OwnerMenu({ shot, onClose, fallbackRef }) {
  const { logout } = useAuth0();
  const { sheetRef, trapTab } = useModalSheet({ onClose, fallbackRef });

  return (
    <div className="mirino-menu" data-no-swipe>
      <div className="mirino-menu-backdrop" onClick={onClose} aria-hidden="true" />
      <section ref={sheetRef} onKeyDown={trapTab} className="mirino-menu-panel" role="dialog" aria-modal="true" aria-labelledby={TITLE_ID}>
        <header className="mirino-menu-head">
          <h2 id={TITLE_ID}>Menu</h2>
          <p className="mirino-menu-target">{shot ? shot.name : 'Nessuna inquadratura a fuoco'}</p>
        </header>
        <ol className="mirino-menu-list">
          {shot && (
            <>
              <li>
                <Link to={`/shots/${shot.id}/edit`} className="mirino-menu-item" data-autofocus>
                  Modifica <span className="mirino-menu-hint" aria-hidden="true">scheda</span>
                </Link>
              </li>
              <li className="mirino-menu-danger">
                <DeleteShot id={shot.id} name={shot.name} />
              </li>
            </>
          )}
          <li>
            <Link to="/shots/new" className="mirino-menu-item">
              Nuova inquadratura <span className="mirino-menu-hint" aria-hidden="true">+</span>
            </Link>
          </li>
          <li>
            <button
              type="button"
              className="mirino-menu-item"
              onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}
            >
              Esci
            </button>
          </li>
        </ol>
        <p className="mirino-menu-foot" aria-hidden="true"><kbd>M</kbd> apre · <kbd>Esc</kbd> chiude</p>
      </section>
    </div>
  );
}
