// Pure helpers for the full-screen viewfinder («Mirino»): no React, no DOM, easy to test.

// A drag shorter than this (px) is a tap, not a swipe.
const SWIPE_MIN = 60;

// The three formats a director checks first: cinema scope, TV/YouTube, phone vertical.
export const ASPECTS = [
  { value: '2.39', label: '2.39:1', ratio: 2.39 },
  { value: '1.78', label: '16:9', ratio: 16 / 9 },
  { value: '0.56', label: '9:16', ratio: 9 / 16 },
];
const LANDSCAPE = '1.78';
const PORTRAIT = '0.56';

/** The format a screen starts in: vertical on a phone held upright. @param {boolean} isPortrait @returns {string} */
export const defaultAspect = (isPortrait) => (isPortrait ? PORTRAIT : LANDSCAPE);

/** Width / height of a format value; an unknown value reads as 16:9. @param {string} value @returns {number} */
export function aspectRatio(value) {
  return (ASPECTS.find((item) => item.value === value) ?? ASPECTS[1]).ratio;
}

/**
 * Black bands that crop a w×h screen to the format `ratio` (width / height), in px.
 * @param {number} ratio @param {number} width @param {number} height
 * @returns {{ top: number, side: number }}
 */
export function maskInsets(ratio, width, height) {
  if (!width || !height) return { top: 0, side: 0 };
  const screen = width / height;
  return {
    top: ratio > screen ? (height - width / ratio) / 2 : 0,
    side: ratio < screen ? (width - height * ratio) / 2 : 0,
  };
}

/**
 * The next stop of the ring, clamped to its ends; -1 when the ring is empty.
 * @param {number} index @param {number} step @param {number} length @returns {number}
 */
export function ringStep(index, step, length) {
  if (length === 0) return -1;
  if (index < 0) return 0;
  return Math.min(Math.max(index + step, 0), length - 1);
}

/**
 * Index of the centre closest to `mark`, or -1 with no centres.
 * @param {number[]} centres @param {number} mark @returns {number}
 */
export function nearestIndex(centres, mark) {
  return centres.reduce(
    (best, centre, index) => (best === -1 || Math.abs(centre - mark) < Math.abs(centres[best] - mark) ? index : best),
    -1,
  );
}

/**
 * +1 (next) for a drag to the left, -1 (previous) to the right, 0 for a tap or a vertical drag.
 * @param {number} dx @param {number} dy @returns {-1 | 0 | 1}
 */
export function swipeDirection(dx, dy) {
  if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy)) return 0;
  return dx < 0 ? 1 : -1;
}

const pad = (n) => String(n).padStart(2, '0');

/** Seconds as the camera's running timecode: HH:MM:SS. @param {number} seconds @returns {string} */
export function timecode(seconds) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(pad).join(':');
}

/** Position in the family as a slate reads it: "09/12". @param {number} index @param {number} total @returns {string} */
export function shotNumber(index, total) {
  return `${index < 0 ? '--' : pad(index + 1)}/${pad(total)}`;
}
