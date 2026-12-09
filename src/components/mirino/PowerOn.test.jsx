import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import PowerOn, { BOOT_MS } from './PowerOn.jsx';

function preferReducedMotion(isReduced) {
  window.matchMedia = vi.fn().mockReturnValue({ matches: isReduced });
}

const boot = () => screen.queryByTestId('mirino-boot');

describe('PowerOn', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
    preferReducedMotion(false);
  });
  afterEach(() => {
    vi.useRealTimers();
    delete window.matchMedia;
  });

  test('the camera powers on at the first visit, then gets out of the way', () => {
    render(<PowerOn />);
    expect(boot()).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(BOOT_MS));

    expect(boot()).not.toBeInTheDocument();
  });

  test('it powers on once per session', () => {
    const { unmount } = render(<PowerOn />);
    act(() => vi.advanceTimersByTime(BOOT_MS));
    unmount();

    render(<PowerOn />);

    expect(boot()).not.toBeInTheDocument();
  });

  test('a key or a click skips it', () => {
    render(<PowerOn />);
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(boot()).not.toBeInTheDocument();

    sessionStorage.clear();
    render(<PowerOn />);
    fireEvent.pointerDown(boot());
    expect(boot()).not.toBeInTheDocument();
  });

  test('the key that skips it does nothing else on the page', () => {
    const pageListener = vi.fn();
    window.addEventListener('keydown', pageListener);
    render(<PowerOn />);

    const event = fireEvent.keyDown(window, { key: 'ArrowRight' });

    expect(event).toBe(false);
    expect(pageListener).not.toHaveBeenCalled();
    expect(screen.queryByTestId('mirino-boot')).not.toBeInTheDocument();
    window.removeEventListener('keydown', pageListener);
  });

  test('it never plays when the user asks for reduced motion', () => {
    preferReducedMotion(true);

    render(<PowerOn />);

    expect(boot()).not.toBeInTheDocument();
  });
});
