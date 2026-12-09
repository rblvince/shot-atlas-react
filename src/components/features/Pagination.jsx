import { Link, useSearchParams } from 'react-router-dom';
import { withFilter } from '../../lib/shots.js';

// Previous / next with links that keep the filters: every page has its own URL.
export default function Pagination({ page, pages }) {
  const [searchParams] = useSearchParams();
  if (pages <= 1) return null;

  const linkTo = (n) => `?${withFilter(searchParams, 'page', String(n))}`;

  return (
    <nav aria-label="Pagine del catalogo" className="pager">
      {page > 1 ? <Link to={linkTo(page - 1)} className="btn btn-outline-light">← Precedente</Link> : <span />}
      <span className="slate-label">Pagina {page} di {pages}</span>
      {page < pages ? <Link to={linkTo(page + 1)} className="btn btn-outline-light">Successiva →</Link> : <span />}
    </nav>
  );
}
