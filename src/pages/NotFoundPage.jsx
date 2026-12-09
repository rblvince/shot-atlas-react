import { Link } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function NotFoundPage() {
  useDocumentTitle('Pagina non trovata');
  return (
    <section className="not-found">
      <p className="slate-label">404</p>
      <h1>Questa scena non è nel copione.</h1>
      <p>La pagina che cerchi non esiste, o l’inquadratura è stata eliminata.</p>
      <Link to="/" className="btn btn-outline-light">Torna alla home</Link>
    </section>
  );
}
