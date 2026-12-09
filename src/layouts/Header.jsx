import { Link, NavLink } from 'react-router-dom';

const navLinks = [
  { label: 'Home', path: '/' },
  { label: 'Catalogo', path: '/shots' },
  { label: 'Nuova inquadratura', path: '/shots/new' },
];

export default function Header() {
  return (
    <header className="site-header">
      <nav className="container d-flex flex-wrap justify-content-between align-items-center gap-3" aria-label="Menu principale">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true" />
          Atlante delle inquadrature
        </Link>
        <ul className="d-flex gap-4 list-unstyled m-0">
          {navLinks.map((item) => (
            <li key={item.path}>
              {/* `end`: "Catalogo" is not active on /shots/new or /shots/:id */}
              <NavLink to={item.path} end className={({ isActive }) => `nav-item-link ${isActive ? 'is-active' : ''}`}>
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
