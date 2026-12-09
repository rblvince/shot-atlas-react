import { useEffect, useRef, useState } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const INITIAL = '[aria-current="true"], [data-autofocus]';

// What a hand-rolled modal panel of the viewfinder needs: focus moves in on open (to the item
// marked current, else the first control), Tab stays inside, Escape closes, and focus goes back
// to what opened it, or to `fallbackRef` when nothing was focused (the panel was opened by a key).
// The page marks the rest of the viewfinder `inert` while a panel is open.
export default function useModalSheet({ onClose, fallbackRef }) {
  const sheetRef = useRef(null);
  // Read once, before the first effect: StrictMode's second run would see the panel's own item.
  const [opener] = useState(() => document.activeElement);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const sheet = sheetRef.current;
    const first = sheet.querySelector(INITIAL) ?? sheet.querySelector(FOCUSABLE);
    first?.focus();
    first?.scrollIntoView?.({ block: 'nearest' });
    return () => {
      // The fallback is read on close on purpose: it must be the toggle rendered now, not at open.
      // oxlint-disable-next-line react-hooks/exhaustive-deps
      const target = opener && opener !== document.body && opener.isConnected ? opener : fallbackRef?.current;
      target?.focus?.();
    };
  }, [opener, fallbackRef]);

  useEffect(() => {
    function handleKey(e) {
      if (e.key !== 'Escape' || e.isComposing) return;
      e.preventDefault();
      onCloseRef.current();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  // Tab from the last control goes back to the first, Shift+Tab from the first to the last.
  function trapTab(e) {
    if (e.key !== 'Tab') return;
    const items = [...sheetRef.current.querySelectorAll(FOCUSABLE)];
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  return { sheetRef, trapTab };
}
