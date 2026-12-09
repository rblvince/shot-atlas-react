import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import { timecode } from '../../lib/mirino.js';

const TICK_MS = 1000;

const NAV_LINKS = [
  { label: 'Mirino', path: '/', auth: false },
  { label: 'Catalogo', path: '/shots', auth: false },
  { label: 'Nuova inquadratura', path: '/shots/new', auth: true },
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
export default function Osd() {
  const { isAuthenticated, logout } = useAuth0();
  const visibleLinks = NAV_LINKS.filter((item) => !item.auth || isAuthenticated);

  return (
    <>
      <p className="osd osd-tl" aria-hidden="true">
        <span className="osd-rec">Rec</span>
        <Timecode />
        <span>4K · 24p</span>
        <span className="osd-wide">ISO 400</span>
      </p>
      <nav className="osd osd-tr" aria-label="Menu principale">
        <Link to="/" className="osd-brand">Atlante delle inquadrature</Link>
        <ul>
          {visibleLinks.map((item) => (
            <li key={item.path}>
              <NavLink to={item.path} end className="osd-link">{item.label}</NavLink>
            </li>
          ))}
          {isAuthenticated && (
            <li>
              <button type="button" className="osd-link" onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}>
                Esci
              </button>
            </li>
          )}
        </ul>
      </nav>
    </>
  );
}
