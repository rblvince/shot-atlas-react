import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import useApi from '../hooks/useApi.js';
import useFamilyShots from '../hooks/useFamilyShots.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import { API_URL } from '../lib/api.js';
import { frameUrl, serverErrorMessage } from '../lib/shots.js';
import { aspectRatio, defaultAspect, ringStep, shotNumber } from '../lib/mirino.js';
import Stage from '../components/mirino/Stage.jsx';
import Osd from '../components/mirino/Osd.jsx';
import Ring from '../components/mirino/Ring.jsx';
import FamilyDial from '../components/mirino/FamilyDial.jsx';
import AspectSwitch from '../components/mirino/AspectSwitch.jsx';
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
  function turnDial(step) {
    const at = familyList.findIndex((family) => family.id === familyId);
    const next = familyList[ringStep(at, step, familyList.length)];
    if (next) chooseFamily(next.id);
  }

  // Re-subscribed on every render, so the handler always sees the current ring.
  useEffect(() => {
    function handleKey(e) {
      // A held key would replace the URL thirty times a second: one press, one stop.
      if (isIgnoredKey(e) || isTyping(e.target) || !(e.key in KEYS)) return;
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
      <Osd />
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
            isOwner={isAuthenticated}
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

      <AspectSwitch value={aspect} onChange={setAspect} />
      <div className="mirino-controls" style={{ '--family': activeFamily?.color }}>
        <FamilyDial families={familyList} activeId={familyId} onSelect={chooseFamily} />
        <Ring shots={ring.shots} activeIndex={index} onSelect={(i) => focusShot(ring.shots[i])} onTurn={turn} />
      </div>
    </Stage>
  );
}
