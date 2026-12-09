import { frameUrl } from '../../lib/shots.js';
import { API_URL } from '../../lib/api.js';
import useModalSheet from '../../hooks/useModalSheet.js';

const TITLE_ID = 'mirino-provini-title';

// The contact sheet: every frame of the family laid out like a developed roll, the one in focus
// circled in grease pencil. A modal over the viewfinder: Escape (or G, from the page) closes it.
export default function Provini({ familyName, shots, activeId, onPick, onClose, fallbackRef }) {
  const { sheetRef, trapTab } = useModalSheet({ onClose, fallbackRef });

  return (
    <div className="mirino-provini" data-no-swipe>
      <div className="mirino-provini-backdrop" onClick={onClose} aria-hidden="true" />
      <section ref={sheetRef} onKeyDown={trapTab} className="mirino-provini-sheet" role="dialog" aria-modal="true" aria-labelledby={TITLE_ID}>
        <header className="mirino-provini-head">
          <h2 id={TITLE_ID}>Provini · {familyName}</h2>
          <span className="mirino-provini-count" aria-hidden="true">{shots.length} fotogrammi</span>
          <button type="button" className="mirino-provini-close" onClick={onClose}>
            Chiudi <kbd>Esc</kbd>
          </button>
        </header>
        <ol className="mirino-provini-roll">
          {shots.map((shot, index) => {
            const src = frameUrl(shot.frame, API_URL);
            return (
              <li key={shot.id} style={{ '--i': index }}>
                <button
                  type="button"
                  className="mirino-provino"
                  aria-current={String(shot.id) === activeId ? 'true' : undefined}
                  onClick={() => onPick(shot)}
                >
                  <span className="mirino-provino-frame">
                    {src ? <img src={src} alt="" loading="lazy" /> : <span className="mirino-provino-blank" />}
                  </span>
                  <span className="mirino-provino-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}A</span>
                  <span className="mirino-provino-name">{shot.name}</span>
                  <span className="mirino-provino-emotion">{shot.emotion}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
