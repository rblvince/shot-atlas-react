import { describe, expect, test } from 'vitest';
import { createWheel } from './wheel.js';

const FRAME = 1 / 60;

// Advance the spring frame by frame until it rests (or give up after five seconds).
function settle(wheel) {
  let frames = 0;
  while (!wheel.isIdle && frames < 300) {
    wheel.step(FRAME);
    frames += 1;
  }
  return frames;
}

// A hand on the ring: grab at t, move by `delta` stops over `ms`, release right after.
function flick(wheel, delta, ms) {
  wheel.grab(0);
  wheel.drag(delta / 2, ms / 2);
  wheel.drag(delta, ms);
  return wheel.release(ms + 5);
}

describe('createWheel', () => {
  test('rests on its stop until something moves it', () => {
    const wheel = createWheel({ count: 5, at: 2 });
    expect(wheel.pos).toBe(2);
    expect(wheel.target).toBe(2);
    expect(wheel.isIdle).toBe(true);
  });

  test('goTo springs to the stop and comes to rest exactly on it', () => {
    const wheel = createWheel({ count: 5 });
    wheel.goTo(3);
    expect(wheel.isIdle).toBe(false);
    wheel.step(FRAME);
    expect(wheel.pos).toBeGreaterThan(0);
    expect(wheel.pos).toBeLessThan(3);

    const frames = settle(wheel);
    expect(frames).toBeLessThan(120);
    expect(wheel.pos).toBe(3);
    expect(wheel.isIdle).toBe(true);
  });

  test('goTo never leaves the ring', () => {
    const wheel = createWheel({ count: 5 });
    wheel.goTo(9);
    expect(wheel.target).toBe(4);
    wheel.goTo(-3);
    expect(wheel.target).toBe(0);
  });

  test('a slow drag lands on the nearest stop', () => {
    const wheel = createWheel({ count: 10, at: 2 });
    wheel.grab(0);
    wheel.drag(1.3, 400);
    expect(wheel.pos).toBeCloseTo(3.3);
    expect(wheel.release(600)).toBe(3);
  });

  test('a fling carries the ring further than the hand went', () => {
    const wheel = createWheel({ count: 20, at: 2 });
    expect(flick(wheel, 1.2, 60)).toBeGreaterThan(4);
  });

  test('a hand that stops before letting go does not fling', () => {
    const wheel = createWheel({ count: 20, at: 2 });
    wheel.grab(0);
    wheel.drag(1.2, 60);
    expect(wheel.release(400)).toBe(3);
  });

  test('past the last stop the ring resists, then springs back', () => {
    const wheel = createWheel({ count: 3, at: 2 });
    wheel.grab(0);
    wheel.drag(2, 500);
    expect(wheel.pos).toBeGreaterThan(2);
    expect(wheel.pos).toBeLessThan(2.6);
    expect(wheel.release(800)).toBe(2);
    settle(wheel);
    expect(wheel.pos).toBe(2);
  });

  test('a fling never runs off the ring', () => {
    const wheel = createWheel({ count: 4, at: 0 });
    expect(flick(wheel, -3, 20)).toBe(0);
    expect(flick(wheel, 3, 20)).toBe(3);
  });

  test('a long pause between frames does not throw the spring off', () => {
    const wheel = createWheel({ count: 5 });
    wheel.goTo(4);
    wheel.step(2);
    expect(Number.isFinite(wheel.pos)).toBe(true);
    expect(Math.abs(wheel.pos)).toBeLessThan(5);
    settle(wheel);
    expect(wheel.pos).toBe(4);
  });

  test('jump puts the ring on a stop at once (reduced motion, a new family)', () => {
    const wheel = createWheel({ count: 5 });
    wheel.goTo(3);
    wheel.step(FRAME);
    wheel.jump(1);
    expect(wheel.pos).toBe(1);
    expect(wheel.isIdle).toBe(true);
  });

  test('a smaller ring keeps its stop inside', () => {
    const wheel = createWheel({ count: 10, at: 8 });
    wheel.resize(3);
    expect(wheel.pos).toBe(2);
    expect(wheel.target).toBe(2);
  });
});
