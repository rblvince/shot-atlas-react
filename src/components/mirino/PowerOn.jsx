import { useEffect, useState } from 'react';

export const BOOT_MS = 1900;
const SEEN_KEY = 'mirino:powered-on';
const CHECKS = ['Ottica · 35 mm · f/2.8', 'Sensore · 4K · 24p', 'Scheda · atlante montato'];

// Reduced motion, or a browser that cannot say (tests, old engines), means no show at all.
function shouldPowerOn() {
  try {
    const isReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
    return !isReduced && sessionStorage.getItem(SEEN_KEY) === null;
  } catch {
    return false;
  }
}

// The camera switching on, once per session: three self-checks, then the shutter blades part
// on the first still. Purely decorative (aria-hidden); any key or click skips it.
export default function PowerOn() {
  const [isOn, setIsOn] = useState(shouldPowerOn);

  useEffect(() => {
    if (!isOn) return undefined;
    try {
      sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      // Storage refused (private mode): the camera powers on again next time, which is harmless.
    }
    const switchOff = () => setIsOn(false);
    // The key that skips the boot does only that: it must not also turn the ring behind it.
    // Capture phase, so it runs before the page's own listener on window.
    const skip = (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      switchOff();
    };
    const timer = setTimeout(switchOff, BOOT_MS);
    window.addEventListener('keydown', skip, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', skip, true);
    };
  }, [isOn]);

  if (!isOn) return null;

  return (
    <div className="mirino-boot" data-testid="mirino-boot" aria-hidden="true" onPointerDown={() => setIsOn(false)}>
      <i className="mirino-boot-blade is-top" />
      <i className="mirino-boot-blade is-bottom" />
      <ul className="mirino-boot-checks">
        {CHECKS.map((check, i) => (
          <li key={check} style={{ '--i': i }}>
            {check} <b>OK</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
