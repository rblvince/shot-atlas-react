import { useEffect, useRef, useState } from 'react';
import { createWheel } from '../../lib/wheel.js';

// A pointer that moves less than this (px) is still a click on a stop.
const DRAG_MIN = 6;
// One notch of the vertical mouse wheel: the amount that turns the ring by one stop, and the pause between notches.
const NOTCH = 40;
const NOTCH_PAUSE_MS = 180;
// Scrolls further apart than this start counting again, so a slow drip never adds up to a turn.
const NOTCH_FORGET_MS = 400;
// Wheels that count in lines (Firefox, some mice) or pages, turned into pixels like the others.
const PIXELS_PER = { 0: 1, 1: 16, 2: 800 };
const inPixels = (delta, mode) => delta * (PIXELS_PER[mode] ?? 1);
// A sideways trackpad swipe is a drag: it lets go when the events stop for this long.
const SWIPE_END_MS = 90;

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

// The zoom ring of the viewfinder: the shots of one family on a scale that turns like a real ring.
// Drag it (it carries on a little when flung, and resists past the ends), swipe sideways on a
// trackpad, step the mouse wheel, click a stop or use the arrow keys (owned by the page).
// The shot changes once, when the hand lets go; a spring then brings the stop under the mark.
// Only the stop in focus is in the Tab order: the others are reached with the arrows.
// Times come from performance.now(), the clock of the animation frames, not from the events.
export default function Ring({ shots, activeIndex, onSelect, onTurn }) {
  const navRef = useRef(null);
  const stripRef = useRef(null);
  const at = Math.max(0, activeIndex);
  const [wheel] = useState(() => createWheel({ count: shots.length, at }));
  const frameRef = useRef(0);
  const pitchRef = useRef(0);
  const pointerRef = useRef(null);
  const hasDraggedRef = useRef(false);
  // Read by the native wheel listener and the animation frames: the props of the latest render.
  const latestRef = useRef({ at, onSelect, onTurn });
  useEffect(() => {
    latestRef.current = { at, onSelect, onTurn };
  });

  function paint() {
    const strip = stripRef.current;
    if (strip) strip.style.transform = `translate3d(${-(wheel.pos + 0.5) * pitchRef.current}px, 0, 0)`;
  }
  function measure() {
    pitchRef.current = stripRef.current?.firstElementChild?.offsetWidth ?? 0;
    paint();
  }
  function animate() {
    if (frameRef.current) return;
    let last = performance.now();
    const frame = (now) => {
      wheel.step((now - last) / 1000);
      last = now;
      paint();
      frameRef.current = wheel.isIdle || wheel.isHeld ? 0 : requestAnimationFrame(frame);
    };
    frameRef.current = requestAnimationFrame(frame);
  }
  function springTo(index) {
    if (prefersReducedMotion()) {
      wheel.jump(index);
      paint();
      return;
    }
    wheel.goTo(index);
    animate();
  }
  // The hand let go of the ring: the stop it rests on is the new shot, at once.
  function letGo(t) {
    const target = wheel.release(t);
    springTo(target);
    if (target !== latestRef.current.at) latestRef.current.onSelect(target);
  }

  // A new family: the ring takes its new stops at once, with no spin across them.
  useEffect(() => {
    wheel.resize(shots.length);
    wheel.jump(latestRef.current.at);
    measure();
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- only a new list of stops re-lays the ring
  }, [shots, wheel]);
  // Whatever turned the ring (a key, the contact sheet, a click), the stop in focus springs under the mark.
  useEffect(() => {
    if (!wheel.isHeld && wheel.target !== at) springTo(at);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- springTo reads only refs and the wheel
  }, [at, wheel]);

  useEffect(() => {
    const nav = navRef.current;
    const swipe = { timer: 0, amount: 0 };
    const notch = { amount: 0, at: -Infinity, last: -Infinity };
    function handleWheel(e) {
      // A pinch on the trackpad arrives as a wheel with ctrlKey: it zooms the page, it does not turn.
      if (e.ctrlKey) return;
      const deltaX = inPixels(e.deltaX, e.deltaMode);
      const deltaY = inPixels(e.deltaY, e.deltaMode);
      const isSideways = Math.abs(deltaX) > Math.abs(deltaY);
      if (!isSideways) {
        const now = performance.now();
        if (now - notch.last > NOTCH_FORGET_MS) notch.amount = 0;
        notch.last = now;
        notch.amount += deltaY;
        if (Math.abs(notch.amount) < NOTCH || now - notch.at < NOTCH_PAUSE_MS) return;
        latestRef.current.onTurn(Math.sign(notch.amount));
        notch.amount = 0;
        notch.at = now;
        return;
      }
      // A sideways swipe must not become the browser's Back gesture.
      e.preventDefault();
      if (!pitchRef.current) return;
      if (!swipe.timer) {
        wheel.grab(performance.now());
        swipe.amount = 0;
      }
      swipe.amount += deltaX;
      wheel.drag(swipe.amount / pitchRef.current, performance.now());
      paint();
      clearTimeout(swipe.timer);
      swipe.timer = setTimeout(() => {
        swipe.timer = 0;
        letGo(performance.now());
      }, SWIPE_END_MS);
    }
    nav.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('resize', measure);
    return () => {
      nav.removeEventListener('wheel', handleWheel);
      window.removeEventListener('resize', measure);
      clearTimeout(swipe.timer);
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- the handlers read the latest props through refs
  }, [wheel]);

  function startDrag(e) {
    if (e.button !== 0) return;
    pointerRef.current = { x: e.clientX, id: e.pointerId };
    hasDraggedRef.current = false;
  }
  function drag(e) {
    const start = pointerRef.current;
    if (!start || !pitchRef.current) return;
    const dx = e.clientX - start.x;
    if (!hasDraggedRef.current) {
      if (Math.abs(dx) < DRAG_MIN) return;
      hasDraggedRef.current = true;
      // The hand catches the ring where it is, even while it is still turning.
      wheel.grab(performance.now());
      start.x = e.clientX;
      stripRef.current.classList.add('is-dragging');
      stripRef.current.setPointerCapture?.(start.id);
      return;
    }
    wheel.drag(-dx / pitchRef.current, performance.now());
    paint();
  }
  function endDrag() {
    if (!pointerRef.current) return;
    pointerRef.current = null;
    if (!hasDraggedRef.current) return;
    stripRef.current.classList.remove('is-dragging');
    letGo(performance.now());
  }
  function choose(index) {
    if (hasDraggedRef.current) {
      hasDraggedRef.current = false;
      return;
    }
    onSelect(index);
  }

  return (
    <nav ref={navRef} className="mirino-ring" aria-label="Ghiera delle inquadrature" data-no-swipe>
      <p className="mirino-ring-hint" aria-hidden="true">◂ gira la ghiera ▸</p>
      <div className="mirino-ring-window">
        <div
          ref={stripRef}
          className="mirino-ring-scale"
          onPointerDown={startDrag}
          onPointerMove={drag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          {shots.map((shot, index) => (
            <button
              key={shot.id}
              type="button"
              className="mirino-stop"
              aria-pressed={index === activeIndex}
              tabIndex={index === at ? 0 : -1}
              onClick={() => choose(index)}
            >
              {shot.name}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
