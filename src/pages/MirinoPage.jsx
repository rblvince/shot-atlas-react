import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import useApi from '../hooks/useApi.js';
import useFamilyShots from '../hooks/useFamilyShots.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import { API_URL } from '../lib/api.js';
import { frameUrl, serverErrorMessage } from '../lib/shots.js';
import { ASPECTS, aspectRatio, defaultAspect, ringStep, shotNumber } from '../lib/mirino.js';
import Stage from '../components/mirino/Stage.jsx';
import Osd from '../components/mirino/Osd.jsx';
import Ring from '../components/mirino/Ring.jsx';
import FamilyDial from '../components/mirino/FamilyDial.jsx';
import AspectSwitch from '../components/mirino/AspectSwitch.jsx';
import PowerOn from '../components/mirino/PowerOn.jsx';
import Provini from '../components/mirino/Provini.jsx';
import OwnerMenu from '../components/mirino/OwnerMenu.jsx';
import ShotInfo, { Intro } from '../components/mirino/ShotInfo.jsx';
import RetryAlert from '../components/ui/RetryAlert.jsx';
import LoadingStatus from '../components/ui/LoadingStatus.jsx';
import '../components/mirino/mirino.css';

// Arrow keys: left/right turn the ring, up/down turn the family dial.
const KEYS = { ArrowRight: ['ring', 1], ArrowLeft: ['ring', -1], ArrowDown: ['family', 1], ArrowUp: ['family', -1] };
const isPortraitScreen = () => window.matchMedia?.('(orientation: portrait)').matches ?? false;
const isIgnoredKey = (e) => e.repeat || e.isComposing || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey;
const isTyping = (target) => Boolean(target.closest?.('input, textarea, select, [contenteditable]'));

// The viewfinder: home ("/") and detail ("/shots/:id") are the same full-screen camera.
// Turning the ring changes the URL, so every shot can be shared and reloaded; the still and the
// title change at once from the ring's entry, the description follows with the detail.
// A 404 (or a 400 for an id like "abc") from the API leads to the frontend 404.
export default function MirinoPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth0();
  const families = useApi('/families');
  const detail = useApi(id ? `/shots/${encodeURIComponent(id)}` : null);
  const [aspect, setAspect] = useState(() => defaultAspect(isPortraitScreen()));
  const [chosenFamily, setChosenFamily] = useState(null);
  const [shotFamily, setShotFamily] = useState(null);
  // One panel at a time over the viewfinder: the contact sheet ('provini') or the owner's 'menu'.
  const [panel, setPanel] = useState(null);
  const sheetToggleRef = useRef(null);
  const menuToggleRef = useRef(null);
  // A family chosen on the dial while a shot is in focus: its first shot, once its stops arrive.
  // A ref, not state: it only tells the effect below what to do when the ring has loaded.
  const jumpRef = useRef(null);
  // "Riprova" disappears with its error: the focus goes to the text of the viewfinder, not the document top.
  const regionRef = useRef(null);
  const retry = (reload) => () => {
    reload();
    regionRef.current?.focus();
  };

  // Never trust the shape of an external answer: a shot without its family is an error, not a crash.
  const answer = detail.data;
  const isShotShaped = answer === null || typeof answer.family?.id === 'number';
  const loaded = isShotShaped && answer !== null && String(answer.id) === id ? answer : null;
  const familyList = Array.isArray(families.data) ? families.data : [];

  // The ring follows the family of the shot in focus, unless the dial has just chosen another one.
  const loadedFamily = loaded?.family.id ?? null;
  // The first shot of a deep link only sets the family: a dial turn made while it loaded stays.
  if (loadedFamily !== null && loadedFamily !== shotFamily) {
    setShotFamily(loadedFamily);
    if (shotFamily !== null) setChosenFamily(null);
  }
  const familyId = chosenFamily ?? shotFamily ?? familyList[0]?.id ?? null;
  const ring = useFamilyShots(familyId);
  const index = id ? ring.shots.findIndex((item) => String(item.id) === id) : -1;
  const shot = loaded ?? ring.shots[index] ?? (id ? null : ring.shots[0] ?? null);
  useDocumentTitle(loaded?.name);

  useEffect(() => {
    if (jumpRef.current === null || ring.isLoading || ring.familyId !== jumpRef.current) return;
    jumpRef.current = null;
    if (ring.shots[0]) navigate(`/shots/${ring.shots[0].id}`, { replace: true });
  }, [ring.isLoading, ring.familyId, ring.shots, navigate]);

  function focusShot(target) {
    if (!target || String(target.id) === id) return;
    // From the home the first turn is a new page (Back returns home); further turns replace it.
    navigate(`/shots/${target.id}`, { replace: Boolean(id) });
  }
  const turn = (step) => focusShot(ring.shots[ringStep(index, step, ring.shots.length)]);
  function chooseFamily(nextId) {
    if (nextId === familyId) return;
    setChosenFamily(nextId);
    jumpRef.current = id ? nextId : null;
  }
  function pickFromSheet(target) {
    setPanel(null);
    focusShot(target);
  }
  const togglePanel = (name) => setPanel((current) => (current === name ? null : name));
  const closePanel = () => setPanel(null);
  function turnDial(step) {
    const at = familyList.findIndex((family) => family.id === familyId);
    const next = familyList[ringStep(at, step, familyList.length)];
    if (next) chooseFamily(next.id);
  }

  // 1–5 turn the dial straight to a family, F turns the format: true when the key was one of them.
  function handleShortcut(key) {
    if (key === 'f') {
      const at = ASPECTS.findIndex((item) => item.value === aspect);
      setAspect(ASPECTS[(at + 1) % ASPECTS.length].value);
      return true;
    }
    if (!/^[1-9]$/.test(key)) return false;
    const family = familyList[Number(key) - 1];
    if (family) chooseFamily(family.id);
    return Boolean(family);
  }

  // Re-subscribed on every render, so the handler always sees the current ring.
  useEffect(() => {
    function handleKey(e) {
      // A held key would replace the URL thirty times a second: one press, one stop.
      // The page owns the keyboard: G and M open and close their panel, Escape is the panel's.
      if (isIgnoredKey(e) || isTyping(e.target)) return;
      // Autofill and some IME events carry no key at all.
      const key = typeof e.key === 'string' ? e.key.toLowerCase() : '';
      if (!key) return;
      if (key === 'g' || (key === 'm' && isAuthenticated)) {
        e.preventDefault();
        togglePanel(key === 'g' ? 'provini' : 'menu');
        return;
      }
      // Behind an open panel the ring, the dial and the format stay still.
      if (panel !== null) return;
      if (handleShortcut(key)) {
        e.preventDefault();
        return;
      }
      if (!(e.key in KEYS)) return;
      e.preventDefault();
      const [control, step] = KEYS[e.key];
      if (control === 'ring') turn(step);
      else turnDial(step);
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  if (detail.status === 404 || detail.status === 400) return <Navigate to="/404" replace />;

  const detailError = detail.error ?? (isShotShaped ? null : serverErrorMessage(null));
  const activeFamily = familyList.find((family) => family.id === familyId);
  const familyName = shot?.family?.name ?? activeFamily?.name ?? '';
  const number = shotNumber(index, ring.shots.length);
  // Announced once per shot, from a region that is always there: name and emotion, not the buttons.
  const announcement = id && shot ? `${shot.name}, ${familyName} ${number}. ${shot.emotion}` : '';
  const total = familyList.reduce((sum, family) => sum + (family._count?.shots ?? 0), 0);

  return (
    <Stage src={frameUrl(shot?.frame, API_URL)} name={shot?.name ?? ''} ratio={aspectRatio(aspect)} onSwipe={turn}>
      {/* Behind an open panel nothing can be reached, by Tab or by a screen reader. */}
      <div className="mirino-layer" inert={panel !== null}>
      <Osd menuRef={menuToggleRef} onMenu={() => togglePanel('menu')} />
      <LoadingStatus isLoading={detail.isLoading}>Caricamento dell’inquadratura…</LoadingStatus>
      <p className="visually-hidden" aria-live="polite">{announcement}</p>
      <div ref={regionRef} tabIndex={-1} className="mirino-region" aria-label="Inquadratura a fuoco">
        {!id && <Intro total={total} />}
        {id && shot && (
          <ShotInfo
            shot={shot}
            detail={loaded}
            familyName={familyName}
            number={number}
          />
        )}
      </div>

      {(families.error || detailError || ring.error) && (
        <div className="mirino-alerts" data-no-swipe>
          {families.error && <RetryAlert onRetry={retry(families.reload)}>{families.error}</RetryAlert>}
          {detailError && (
            <>
              <RetryAlert onRetry={retry(detail.reload)}>{detailError}</RetryAlert>
              <Link to="/shots" className="btn btn-sm btn-outline-light">Torna al catalogo</Link>
            </>
          )}
          {ring.error && <RetryAlert onRetry={retry(ring.reload)}>{ring.error}</RetryAlert>}
        </div>
      )}

      <button
        type="button"
        ref={sheetToggleRef}
        className="mirino-sheet-toggle"
        aria-haspopup="dialog"
        aria-keyshortcuts="G"
        data-no-swipe
        onClick={() => togglePanel('provini')}
      >
        Provini <kbd aria-hidden="true">G</kbd>
      </button>
      <AspectSwitch value={aspect} onChange={setAspect} />
      <div className="mirino-controls" style={{ '--family': activeFamily?.color }}>
        <FamilyDial families={familyList} activeId={familyId} onSelect={chooseFamily} />
        <Ring shots={ring.shots} activeIndex={index} onSelect={(i) => focusShot(ring.shots[i])} onTurn={turn} />
      </div>
      </div>
      {panel === 'provini' && (
        <Provini
          familyName={activeFamily?.name ?? ''}
          shots={ring.shots}
          activeId={shot ? String(shot.id) : undefined}
          onPick={pickFromSheet}
          onClose={closePanel}
          fallbackRef={sheetToggleRef}
        />
      )}
      {panel === 'menu' && isAuthenticated && (
        <OwnerMenu shot={loaded} onClose={closePanel} fallbackRef={menuToggleRef} />
      )}
      <PowerOn />
    </Stage>
  );
}
