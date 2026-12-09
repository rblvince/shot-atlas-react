import { useEffect, useRef } from 'react';
import { nearestIndex } from '../../lib/mirino.js';

// After the last scroll event, how long the ring waits before it reads which stop is under the mark.
const SETTLE_MS = 140;
// A mouse drag shorter than this (px) is still a click on a stop.
const DRAG_MIN = 6;
// One notch of the wheel: the scroll amount that turns the ring by one stop, and the pause between notches.
const NOTCH = 40;
const NOTCH_PAUSE_MS = 180;

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

// The zoom ring of the viewfinder: the shots of one family on a scale.
// Turn it by dragging, scrolling (it settles on the stop under the mark), the mouse wheel or a click.
export default function Ring({ shots, activeIndex, onSelect, onTurn }) {
  const stripRef = useRef(null);
  const settleRef = useRef(0);
  const dragRef = useRef(null);
  const hasDraggedRef = useRef(false);
  const wheelRef = useRef({ amount: 0, at: 0 });
  // Only a hand on the ring may turn it: the browser's own scrolling (snap on load, the slide
  // to the active stop) must never choose a shot by itself.
  const isTouchedRef = useRef(false);
  const touch = () => { isTouchedRef.current = true; };
  // settle() runs from a timer: it must see the ring as it is now, not as it was at the last scroll.
  const latestRef = useRef({ activeIndex, onSelect });
  useEffect(() => { latestRef.current = { activeIndex, onSelect }; });

  // The active stop slides under the mark, whatever turned the ring.
  useEffect(() => {
    isTouchedRef.current = false;
    const stop = stripRef.current?.children[activeIndex];
    stop?.scrollIntoView?.({ inline: 'center', block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [activeIndex, shots]);
  useEffect(() => () => clearTimeout(settleRef.current), []);

  function settle() {
    const strip = stripRef.current;
    if (!strip || dragRef.current || !isTouchedRef.current) return;
    isTouchedRef.current = false;
    const centres = [...strip.children].map((stop) => stop.offsetLeft + stop.offsetWidth / 2);
    const index = nearestIndex(centres, strip.scrollLeft + strip.clientWidth / 2);
    const latest = latestRef.current;
    if (index !== -1 && index !== latest.activeIndex) latest.onSelect(index);
  }
  function handleScroll() {
    clearTimeout(settleRef.current);
    settleRef.current = setTimeout(settle, SETTLE_MS);
  }

  function handleWheel(e) {
    touch();
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; // a sideways trackpad scroll moves the strip itself
    const wheel = wheelRef.current;
    wheel.amount += e.deltaY;
    if (Math.abs(wheel.amount) < NOTCH || e.timeStamp - wheel.at < NOTCH_PAUSE_MS) return;
    onTurn(Math.sign(wheel.amount));
    wheelRef.current = { amount: 0, at: e.timeStamp };
  }

  function startDrag(e) {
    touch();
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    dragRef.current = { x: e.clientX, left: stripRef.current.scrollLeft };
    hasDraggedRef.current = false;
  }
  function drag(e) {
    const start = dragRef.current;
    if (!start) return;
    const dx = e.clientX - start.x;
    if (!hasDraggedRef.current && Math.abs(dx) < DRAG_MIN) return;
    if (!hasDraggedRef.current) {
      hasDraggedRef.current = true;
      stripRef.current.classList.add('is-dragging');
      stripRef.current.setPointerCapture?.(e.pointerId);
    }
    stripRef.current.scrollLeft = start.left - dx;
  }
  function endDrag() {
    if (!dragRef.current) return;
    dragRef.current = null;
    stripRef.current.classList.remove('is-dragging');
    handleScroll();
  }
  function choose(index) {
    if (hasDraggedRef.current) {
      hasDraggedRef.current = false;
      return;
    }
    onSelect(index);
  }

  return (
    <nav className="mirino-ring" aria-label="Ghiera delle inquadrature" data-no-swipe>
      <p className="mirino-ring-hint" aria-hidden="true">◂ gira la ghiera ▸</p>
      <div
        ref={stripRef}
        className="mirino-ring-scale"
        onScroll={handleScroll}
        onWheel={handleWheel}
        onTouchStart={touch}
        onPointerDown={startDrag}
        onPointerMove={drag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {shots.map((shot, index) => (
          <button key={shot.id} type="button" className="mirino-stop" aria-pressed={index === activeIndex} onClick={() => choose(index)}>
            {shot.name}
          </button>
        ))}
      </div>
    </nav>
  );
}
