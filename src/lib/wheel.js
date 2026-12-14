// The physics of the zoom ring, with no DOM and no clock of its own: positions are in stops
// (0 … count - 1), times in milliseconds, and the caller advances it with step(seconds) once a frame.
// A hand drags it (with rubber-band resistance past the ends), lets go (a fling travels further),
// and a damped spring brings it to rest exactly on a stop.

// A frame longer than this (a background tab, a slow device) is cut: the spring must stay stable.
const MAX_FRAME_S = 0.034;
const SUBSTEPS = 4;
// Close enough to the stop, and slow enough, to call it at rest.
const REST_DISTANCE = 0.0008;
const REST_SPEED = 0.01;
// Only the last tenth of a second of the hand sets the speed of a fling.
const SAMPLE_WINDOW_MS = 100;
// A hand still for longer than this before letting go throws nothing.
const STILL_HAND_MS = 80;
const MIN_SAMPLE_MS = 8;
// How hard the ring resists past its ends: the further, the stiffer.
const RUBBER = 1.8;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const band = (over) => over / (1 + over * RUBBER);

/**
 * @param {{ count: number, at?: number, stiffness?: number, damping?: number, projection?: number, maxSpeed?: number }} options
 *   stiffness and damping shape the spring; projection is how far (in seconds of travel) a fling carries;
 *   maxSpeed caps a fling, in stops per second.
 */
export function createWheel({ count, at = 0, stiffness = 170, damping = 24, projection = 0.3, maxSpeed = 40 }) {
  let size = Math.max(1, count);
  let pos = clamp(at, 0, size - 1);
  let target = pos;
  let vel = 0;
  let mode = 'idle';
  let base = 0;
  let samples = [];

  const lastStop = () => size - 1;
  const toStop = (value) => clamp(Math.round(value), 0, lastStop());
  const rubber = (raw) => {
    if (raw < 0) return -band(-raw);
    if (raw > lastStop()) return lastStop() + band(raw - lastStop());
    return raw;
  };

  function flingSpeed(releasedAt) {
    const first = samples[0];
    const last = samples[samples.length - 1];
    const seconds = (last.t - first.t) / 1000;
    const isMoving = seconds * 1000 > MIN_SAMPLE_MS && releasedAt - last.t < STILL_HAND_MS;
    return isMoving ? clamp((last.raw - first.raw) / seconds, -maxSpeed, maxSpeed) : 0;
  }

  return {
    get pos() { return pos; },
    get target() { return target; },
    get isIdle() { return mode === 'idle'; },
    get isHeld() { return mode === 'drag'; },

    /** A ring with another number of stops (a family loaded): what is past the end comes back inside. */
    resize(nextCount) {
      size = Math.max(1, nextCount);
      target = toStop(target);
      if (mode === 'idle') pos = target;
    },

    /** Straight onto a stop, no motion: reduced motion, or a ring that has just changed family. */
    jump(index) {
      target = toStop(index);
      pos = target;
      vel = 0;
      mode = 'idle';
    },

    /** Spring to a stop: a click, a key, the contact sheet, a notch of the mouse wheel. */
    goTo(index) {
      target = toStop(index);
      mode = 'spring';
    },

    grab(t) {
      mode = 'drag';
      vel = 0;
      base = pos;
      samples = [{ t, raw: pos }];
    },

    /** The hand has moved by `delta` stops since grab(). */
    drag(delta, t) {
      if (mode !== 'drag') return;
      const raw = base + delta;
      pos = rubber(raw);
      samples = [...samples, { t, raw }].filter((sample, i, all) => i >= all.length - 2 || t - sample.t <= SAMPLE_WINDOW_MS);
    },

    /** The hand lets go: returns the stop the ring will come to rest on. */
    release(t) {
      if (mode !== 'drag') return target;
      vel = flingSpeed(t);
      target = toStop(pos + vel * projection);
      mode = 'spring';
      return target;
    },

    /** Advance the spring by `seconds`; a held or resting ring does not move by itself. */
    step(seconds) {
      if (mode !== 'spring') return pos;
      const dt = Math.min(MAX_FRAME_S, Math.max(0, seconds)) / SUBSTEPS;
      for (let k = 0; k < SUBSTEPS; k += 1) {
        vel += (-stiffness * (pos - target) - damping * vel) * dt;
        pos += vel * dt;
      }
      if (Math.abs(pos - target) < REST_DISTANCE && Math.abs(vel) < REST_SPEED) {
        pos = target;
        vel = 0;
        mode = 'idle';
      }
      return pos;
    },
  };
}
