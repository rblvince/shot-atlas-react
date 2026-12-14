import { useEffect, useState } from 'react';
import { frameSrcSet, frameUrl, searchPath } from '../../lib/shots.js';
import { API_URL } from '../../lib/api.js';
import useApi from '../../hooks/useApi.js';
import useModalSheet from '../../hooks/useModalSheet.js';

// The roll's cells are 200–300 px wide, two per row on a phone.
const PROVINO_SIZES = '(max-width: 760px) 50vw, 300px';

const TITLE_ID = 'mirino-provini-title';
// Wait for a pause in the typing: one request per word, not one per letter.
const SEARCH_DELAY_MS = 250;

// The contact sheet: every frame of the family laid out like a developed roll, the one in focus
// circled in grease pencil. A modal over the viewfinder: Escape (or G, from the page) closes it.
// The search field looks through every family at once: its results replace the roll while it has text.
export default function Provini({ familyName, shots, activeId, onPick, onClose, fallbackRef }) {
  const { sheetRef, trapTab } = useModalSheet({ onClose, fallbackRef });
  const [text, setText] = useState('');
  const [path, setPath] = useState(null);
  const search = useApi(path);

  useEffect(() => {
    const timer = setTimeout(() => setPath(searchPath(text)), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text]);

  const wanted = searchPath(text);
  const isSearching = wanted !== null;
  // Until the request catches up with the words, the answer on screen belongs to older words: hide it.
  const isCurrent = wanted === path;
  const found = isCurrent && Array.isArray(search.data?.results) ? search.data.results : [];
  const roll = isSearching ? found : shots;
  const status = searchStatus({ isSearching, isCurrent, search, found, text });

  return (
    <div className="mirino-provini" data-no-swipe>
      <div className="mirino-provini-backdrop" onClick={onClose} aria-hidden="true" />
      <section ref={sheetRef} onKeyDown={trapTab} className="mirino-provini-sheet" role="dialog" aria-modal="true" aria-labelledby={TITLE_ID}>
        <header className="mirino-provini-head">
          <h2 id={TITLE_ID}>Provini · {familyName}</h2>
          <span className="mirino-provini-count" aria-hidden="true">{shots.length} fotogrammi</span>
          <input
            type="search"
            className="mirino-provini-search"
            aria-label="Cerca in tutte le famiglie"
            placeholder="Cerca in tutte le famiglie"
            maxLength={50}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button type="button" className="mirino-provini-close" onClick={onClose}>
            Chiudi <kbd>Esc</kbd>
          </button>
        </header>
        <p className="mirino-provini-status" role="status">{status}</p>
        <ol className="mirino-provini-roll">
          {roll.map((shot, index) => (
            <Provino key={shot.id} shot={shot} index={index} isActive={String(shot.id) === activeId} showFamily={isSearching} onPick={onPick} />
          ))}
        </ol>
      </section>
    </div>
  );
}

function searchStatus({ isSearching, isCurrent, search, found, text }) {
  if (!isSearching) return '';
  if (!isCurrent) return 'Cerco…';
  if (search.error) return search.error;
  if (search.isLoading || search.data === null) return 'Cerco…';
  if (found.length === 0) return `Nessuna inquadratura per «${text.trim()}».`;
  return found.length === 1 ? '1 inquadratura trovata' : `${found.length} inquadrature trovate`;
}

function Provino({ shot, index, isActive, showFamily, onPick }) {
  const src = frameUrl(shot.frame, API_URL);
  const srcSet = frameSrcSet(shot.frame, API_URL);
  return (
    <li style={{ '--i': index }}>
      <button type="button" className="mirino-provino" aria-current={isActive ? 'true' : undefined} onClick={() => onPick(shot)}>
        <span className="mirino-provino-frame">
          {src ? <img src={src} srcSet={srcSet ?? undefined} sizes={srcSet ? PROVINO_SIZES : undefined} alt="" loading="lazy" /> : <span className="mirino-provino-blank" />}
        </span>
        <span className="mirino-provino-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}A</span>
        <span className="mirino-provino-name">{shot.name}</span>
        <span className="mirino-provino-emotion">
          {showFamily && shot.family?.name ? `${shot.family.name} · ` : ''}{shot.emotion}
        </span>
      </button>
    </li>
  );
}
