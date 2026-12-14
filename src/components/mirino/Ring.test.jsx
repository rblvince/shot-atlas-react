import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import Ring from './Ring.jsx';

// jsdom lays nothing out: every stop is given the 140 px of the real scale.
const PITCH = 140;
// The clock the ring reads (performance.now): the tests move it by hand.
let clock = 0;
const SHOTS = ['Uno', 'Due', 'Tre', 'Quattro', 'Cinque', 'Sei'].map((name, i) => ({ id: i + 1, name }));

function renderRing(props = {}) {
  const handlers = { onSelect: vi.fn(), onTurn: vi.fn() };
  render(<Ring shots={SHOTS} activeIndex={1} {...handlers} {...props} />);
  const ring = screen.getByRole('navigation', { name: 'Ghiera delle inquadrature' });
  return { ...handlers, ring, strip: ring.querySelector('.mirino-ring-scale') };
}

// A hand on the strip: press, move in steps of `dx` px `every` ms apart, let go.
function dragStrip(strip, { dx, steps = 4, every = 40, pauseBeforeUp = 0 }) {
  fireEvent.pointerDown(strip, { button: 0, clientX: 500, pointerId: 1 });
  for (let i = 1; i <= steps; i += 1) {
    clock += every;
    fireEvent.pointerMove(strip, { clientX: 500 + dx * i, pointerId: 1 });
  }
  clock += pauseBeforeUp;
  fireEvent.pointerUp(strip, { clientX: 500 + dx * steps, pointerId: 1 });
}

describe('Ring', () => {
  beforeEach(() => {
    clock = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => clock);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(PITCH);
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test('the stop in focus sits under the mark', () => {
    const { strip } = renderRing();
    // Stop 1 of 140 px: its centre is 1.5 pitches from the start of the strip.
    expect(strip.style.transform).toBe(`translate3d(${-1.5 * PITCH}px, 0px, 0px)`);
  });

  test('only the stop in focus is in the Tab order', () => {
    const { ring } = renderRing();
    const stops = within(ring).getAllByRole('button');
    expect(stops.map((stop) => stop.tabIndex)).toEqual([-1, 0, -1, -1, -1, -1]);
    expect(within(ring).getByRole('button', { name: 'Due' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('a slow drag of two stops to the left chooses the shot two stops on, once', () => {
    const { strip, onSelect } = renderRing();
    dragStrip(strip, { dx: -PITCH / 2, steps: 5, every: 40, pauseBeforeUp: 200 });
    // The first move past the threshold only catches the ring: four half-stops = two stops.
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(3);
  });

  test('a fling travels further than the hand', () => {
    const { strip, onSelect } = renderRing();
    dragStrip(strip, { dx: -PITCH / 4, steps: 5, every: 10 });
    expect(onSelect.mock.calls[0][0]).toBeGreaterThan(2);
  });

  test('a drag does not also click the stop it started on', () => {
    const { strip, ring, onSelect } = renderRing();
    dragStrip(strip, { dx: -PITCH / 2, steps: 5, every: 40, pauseBeforeUp: 200 });
    fireEvent.click(within(ring).getByRole('button', { name: 'Uno' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  test('a click on a stop chooses it', () => {
    const { ring, onSelect } = renderRing();
    fireEvent.click(within(ring).getByRole('button', { name: 'Cinque' }));
    expect(onSelect).toHaveBeenCalledWith(4);
  });

  test('a notch of the mouse wheel turns the ring by one stop', () => {
    const { ring, onTurn } = renderRing();
    fireEvent.wheel(ring, { deltaY: 100 });
    clock += 50;
    fireEvent.wheel(ring, { deltaY: 100 });
    expect(onTurn).toHaveBeenCalledTimes(1);
    expect(onTurn).toHaveBeenCalledWith(1);
  });

  test('a wheel that counts in lines (Firefox) turns as much as one that counts in pixels', () => {
    const { ring, onTurn } = renderRing();
    fireEvent.wheel(ring, { deltaY: 3, deltaMode: 1 });
    expect(onTurn).toHaveBeenCalledWith(1);
  });

  test('a pinch-zoom on the trackpad does not turn the ring', () => {
    const { ring, onTurn } = renderRing();
    fireEvent.wheel(ring, { deltaY: 100, ctrlKey: true });
    expect(onTurn).not.toHaveBeenCalled();
  });

  test('small scrolls far apart do not add up to a turn', () => {
    const { ring, onTurn } = renderRing();
    for (let i = 0; i < 5; i += 1) {
      fireEvent.wheel(ring, { deltaY: 10 });
      clock += 1000;
    }
    expect(onTurn).not.toHaveBeenCalled();
  });

  test('a sideways swipe is kept from the browser and lets go after a pause', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { ring, onSelect } = renderRing();
    const swipe = new WheelEvent('wheel', { deltaX: PITCH, bubbles: true, cancelable: true });
    ring.dispatchEvent(swipe);
    expect(swipe.defaultPrevented).toBe(true);
    expect(onSelect).not.toHaveBeenCalled();

    clock += 200;
    vi.advanceTimersByTime(200);
    expect(onSelect).toHaveBeenCalledWith(2);
    vi.useRealTimers();
  });
});
