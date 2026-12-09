import { Link } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import outOfFocusFrame from '../assets/fuori-fuoco.png';

export default function NotFoundPage() {
  useDocumentTitle('Pagina non trovata');
  return (
    <section className="not-found">
      <figure className="not-found-frame">
        <img
          src={outOfFocusFrame}
          width="640"
          height="360"
          className="frame-pixel"
          alt="Fotogramma fuori fuoco di una strada di notte"
        />
        <figcaption className="slate-label">404 · Fuori fuoco</figcaption>
      </figure>
      <h1>Questa scena non è nel copione.</h1>
      <p>La pagina che cerchi non esiste, o l’inquadratura è stata eliminata.</p>
      <Link to="/" className="btn btn-outline-light">Torna alla home</Link>
    </section>
  );
}
