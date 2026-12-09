import { Link, NavLink } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';

const navLinks = [
  { label: 'Mirino', path: '/', auth: false },
  { label: 'Catalogo', path: '/shots', auth: false },
  { label: 'Nuova inquadratura', path: '/shots/new', auth: true },
];

export default function Header() {
  const { isAuthenticated, logout } = useAuth0();
  // Public items for everyone; the auth ones only for the owner. No login link: the owner knows /login.
  const visibleLinks = navLinks.filter((item) => !item.auth || isAuthenticated);

  return (
    <header className="site-header">
      <nav className="container d-flex flex-wrap justify-content-between align-items-center gap-3" aria-label="Menu principale">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true" /><span className="brand-rec" aria-hidden="true">REC</span>
          Atlante delle inquadrature
        </Link>
        <ul className="site-nav d-flex flex-wrap align-items-center list-unstyled m-0">
          {visibleLinks.map((item) => (
            <li key={item.path}>
              {/* `end`: "Catalogo" is not active on /shots/new or /shots/:id */}
              <NavLink to={item.path} end className={({ isActive }) => `nav-item-link ${isActive ? 'is-active' : ''}`}>
                {item.label}
              </NavLink>
            </li>
          ))}
          {isAuthenticated && (
            <li>
              <button type="button" className="btn btn-outline-light btn-sm" onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}>
                Esci
              </button>
            </li>
          )}
        </ul>
      </nav>
    </header>
  );
}
