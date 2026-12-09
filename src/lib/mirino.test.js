import { describe, expect, test } from 'vitest';
import { ASPECTS, aspectRatio, defaultAspect, maskInsets, nearestIndex, ringStep, shotNumber, swipeDirection, timecode } from './mirino.js';

describe('maskInsets', () => {
  test('a wider format than the screen masks top and bottom', () => {
    // 1600×900 screen (16:9) seen in 2.39:1 → the picture is 1600/2.39 ≈ 669 px tall
    const { top, side } = maskInsets(2.39, 1600, 900);
    expect(side).toBe(0);
    expect(top).toBeCloseTo((900 - 1600 / 2.39) / 2);
  });

  test('a narrower format than the screen masks left and right', () => {
    const { top, side } = maskInsets(9 / 16, 1600, 900);
    expect(top).toBe(0);
    expect(side).toBeCloseTo((1600 - 900 * (9 / 16)) / 2);
  });

  test('the same format as the screen masks nothing', () => {
    expect(maskInsets(16 / 9, 1600, 900)).toEqual({ top: 0, side: 0 });
  });

  test('an empty screen (not laid out yet) masks nothing', () => {
    expect(maskInsets(2.39, 0, 0)).toEqual({ top: 0, side: 0 });
  });
});

describe('ringStep', () => {
  test('moves by the step and stays inside the ring', () => {
    expect(ringStep(3, 1, 12)).toBe(4);
    expect(ringStep(3, -1, 12)).toBe(2);
    expect(ringStep(11, 1, 12)).toBe(11);
    expect(ringStep(0, -1, 12)).toBe(0);
  });

  test('a ring with nothing on it has no position', () => {
    expect(ringStep(0, 1, 0)).toBe(-1);
  });

  test('an unknown position starts from the first stop', () => {
    expect(ringStep(-1, 1, 5)).toBe(0);
  });
});

describe('nearestIndex', () => {
  test('picks the stop whose centre is closest to the mark', () => {
    expect(nearestIndex([70, 210, 350, 490], 330)).toBe(2);
    expect(nearestIndex([70, 210, 350, 490], 0)).toBe(0);
  });

  test('no stops, no index', () => {
    expect(nearestIndex([], 100)).toBe(-1);
  });
});

describe('swipeDirection', () => {
  test('a long horizontal drag turns the ring', () => {
    expect(swipeDirection(-120, 10)).toBe(1);
    expect(swipeDirection(120, -10)).toBe(-1);
  });

  test('a short or mostly vertical drag does nothing', () => {
    expect(swipeDirection(30, 0)).toBe(0);
    expect(swipeDirection(90, 160)).toBe(0);
  });
});

describe('timecode', () => {
  test('reads hours, minutes and seconds with two digits each', () => {
    expect(timecode(0)).toBe('00:00:00');
    expect(timecode(75)).toBe('00:01:15');
    expect(timecode(3 * 3600 + 7)).toBe('03:00:07');
  });
});

describe('shotNumber', () => {
  test('pads the position and the total like a slate', () => {
    expect(shotNumber(8, 12)).toBe('09/12');
  });

  test('an unknown position reads as dashes', () => {
    expect(shotNumber(-1, 12)).toBe('--/12');
  });
});

describe('formats', () => {
  test('a portrait screen starts in 9:16, a landscape one in 16:9', () => {
    expect(defaultAspect(true)).toBe('0.56');
    expect(defaultAspect(false)).toBe('1.78');
  });

  test('every format has a ratio, an unknown value falls back to 16:9', () => {
    expect(ASPECTS.map((item) => item.label)).toEqual(['2.39:1', '16:9', '9:16']);
    expect(aspectRatio('2.39')).toBe(2.39);
    expect(aspectRatio('nope')).toBeCloseTo(16 / 9);
  });
});
