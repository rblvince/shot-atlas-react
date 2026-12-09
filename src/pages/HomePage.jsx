import { useRef } from 'react';
import { Link } from 'react-router-dom';
import useApi from '../hooks/useApi.js';
import Loader from '../components/ui/Loader.jsx';
import RetryAlert from '../components/ui/RetryAlert.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import { API_URL } from '../lib/api.js';
import { frameUrl } from '../lib/shots.js';

// The opening still of the home: the widest shot of the atlas.
const HERO_FRAME = frameUrl('/frames/campo-lunghissimo.jpg', API_URL);

// Home: the five families; each one opens the catalogue already filtered.
export default function HomePage() {
  useDocumentTitle();
  const { data: families, error, isLoading, reload } = useApi('/families');
  const headingRef = useRef(null);
  function retry() {
    reload();
    headingRef.current?.focus();
  }

  return (
    <>
      <section className="hero" style={{ '--hero-frame': `url("${HERO_FRAME}")` }}>
        <span className="vf-corner is-tl" aria-hidden="true" />
        <span className="vf-corner is-tr" aria-hidden="true" />
        <span className="vf-corner is-bl" aria-hidden="true" />
        <span className="vf-corner is-br" aria-hidden="true" />
        <p className="vf-osd hero-osd" aria-hidden="true">
          <span className="vf-rec">REC</span>
          <span>50 inquadrature · 5 famiglie</span>
        </p>
        <p className="slate-label">Atlante delle inquadrature</p>
        <h1 ref={headingRef} tabIndex={-1} className="hero-title">Ogni inquadratura racconta un’emozione.</h1>
        <p className="hero-lead">
          Un catalogo di inquadrature del cinema, ognuna con il suo fotogramma e il modo di girarla con il telefono.
          Scegli una famiglia per cominciare.
        </p>
      </section>

      {isLoading && <Loader />}
      {error && <RetryAlert onRetry={retry}>{error}</RetryAlert>}
      {families !== null && (
        <ol className="family-list">
          {families.map((family, index) => (
            <li key={family.id} style={{ '--family': family.color }}>
              <Link to={`/shots?family=${family.id}`} className="family-link">
                <span className="family-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="family-name">{family.name}</span>
                <span className="slate-label family-count">
                  {family._count.shots} {family._count.shots === 1 ? 'inquadratura' : 'inquadrature'}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}

      <Link to="/shots" className="btn btn-focus mt-4">Sfoglia tutto l’atlante</Link>
    </>
  );
}
