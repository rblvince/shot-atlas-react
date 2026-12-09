import { useEffect, useRef, useState } from 'react';
import { maskInsets, swipeDirection } from '../../lib/mirino.js';

// A drag that starts on a control is that control's, never a swipe of the picture.
const NOT_A_SWIPE = 'a, button, input, select, textarea, [data-no-swipe]';

// The whole screen is the camera: the still fills it, black masks crop it to the chosen format,
// the yellow AF square follows the pointer and a horizontal swipe turns the ring.
// A new still racks into focus over the previous one, which stays underneath until it is sharp.
// Pointer and size are written straight to CSS variables: moving the mouse re-renders nothing.
export default function Stage({ src, name, ratio, onSwipe, children }) {
  const rootRef = useRef(null);
  const swipeRef = useRef(null);
  const [shown, setShown] = useState({ current: src, previous: null });
  const [failedSrc, setFailedSrc] = useState(null);
  if (shown.current !== src) setShown({ current: src, previous: shown.current });

  useEffect(() => {
    const root = rootRef.current;
    function fit() {
      const { top, side } = maskInsets(ratio, root.clientWidth, root.clientHeight);
      root.style.setProperty('--mask-top', `${top}px`);
      root.style.setProperty('--mask-side', `${side}px`);
    }
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [ratio]);

  function moveFocus(e) {
    rootRef.current.style.setProperty('--af-x', `${e.clientX}px`);
    rootRef.current.style.setProperty('--af-y', `${e.clientY}px`);
  }
  function startSwipe(e) {
    swipeRef.current = e.target.closest?.(NOT_A_SWIPE) ? null : { x: e.clientX, y: e.clientY };
  }
  function endSwipe(e) {
    const start = swipeRef.current;
    swipeRef.current = null;
    if (!start) return;
    const direction = swipeDirection(e.clientX - start.x, e.clientY - start.y);
    if (direction !== 0) onSwipe(direction);
  }

  const isMissing = !shown.current || shown.current === failedSrc;

  return (
    <main
      ref={rootRef}
      className="mirino"
      onPointerMove={moveFocus}
      onPointerDown={startSwipe}
      onPointerUp={endSwipe}
      onPointerCancel={() => { swipeRef.current = null; }}
    >
      <div className="mirino-frames">
        {shown.previous && shown.previous !== failedSrc && (
          <img key={`was-${shown.previous}`} className="mirino-photo is-leaving" src={shown.previous} alt="" aria-hidden="true" />
        )}
        {isMissing ? (
          <div className="mirino-photo mirino-empty" role="img" aria-label="Fotogramma non ancora disponibile">
            <span>Nessun fotogramma</span>
          </div>
        ) : (
          <img
            key={shown.current}
            className="mirino-photo is-racking"
            src={shown.current}
            alt={`Fotogramma: ${name}`}
            onLoad={(e) => e.currentTarget.classList.add('is-sharp')}
            onError={() => setFailedSrc(shown.current)}
          />
        )}
      </div>
      <div className="mirino-mask is-top" aria-hidden="true" />
      <div className="mirino-mask is-bottom" aria-hidden="true" />
      <div className="mirino-mask is-left" aria-hidden="true" />
      <div className="mirino-mask is-right" aria-hidden="true" />
      <div className="mirino-corners" aria-hidden="true"><i /><i /><i /><i /></div>
      {/* keyed by the still, so the square hunts and locks again on every new shot */}
      <span key={`af-${shown.current}`} className="mirino-af" aria-hidden="true" />
      {children}
    </main>
  );
}
