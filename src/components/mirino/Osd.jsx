import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import { timecode } from '../../lib/mirino.js';

const TICK_MS = 1000;

const NAV_LINKS = [
  { label: 'Mirino', path: '/', className: 'osd-home' },
  { label: 'Catalogo', path: '/shots' },
];

// The camera's running timecode: it only re-renders itself, once a second.
function Timecode() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSeconds((current) => current + 1), TICK_MS);
    return () => clearInterval(id);
  }, []);
  return <span>{timecode(seconds)}</span>;
}

// On-screen display of the viewfinder: the REC readout top left, the menu top right.
// The owner gets the MENU button: new shot, edit, delete and log out live in OwnerMenu.
export default function Osd({ onMenu, menuRef }) {
  const { isAuthenticated } = useAuth0();

  return (
    <>
      <p className="osd osd-tl" aria-hidden="true">
        <span className="osd-rec">Rec</span>
        <Timecode />
        <span className="osd-mid">4K · 24p</span>
        <span className="osd-wide">ISO 400</span>
      </p>
      <nav className="osd osd-tr" aria-label="Menu principale">
        <Link to="/" className="osd-brand">Atlante delle inquadrature</Link>
        <ul>
          {NAV_LINKS.map((item) => (
            <li key={item.path} className={item.className}>
              <NavLink to={item.path} end className="osd-link">{item.label}</NavLink>
            </li>
          ))}
          {isAuthenticated && (
            <li>
              <button ref={menuRef} type="button" className="osd-link osd-menu" aria-haspopup="dialog" aria-keyshortcuts="M" onClick={onMenu}>
                Menu <kbd aria-hidden="true">M</kbd>
              </button>
            </li>
          )}
        </ul>
      </nav>
    </>
  );
}
