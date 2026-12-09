import { Link, useSearchParams } from 'react-router-dom';
import useApi from '../hooks/useApi.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import { buildShotsQuery, serverErrorMessage } from '../lib/shots.js';
import ShotFilters from '../components/features/ShotFilters.jsx';
import ShotCard from '../components/features/ShotCard.jsx';
import Pagination from '../components/features/Pagination.jsx';
import Loader from '../components/ui/Loader.jsx';
import Alert from '../components/ui/Alert.jsx';

// Catalogue: the filters live in the URL (?family=&equipment=&page=), the API does the filtering.
export default function ShotsPage() {
  const [searchParams] = useSearchParams();
  const query = buildShotsQuery(searchParams);
  const { data: families } = useApi('/families');
  const { data: answer, error: requestError, isLoading } = useApi(`/shots${query ? `?${query}` : ''}`);
  // Never trust the shape of an external answer: without a results list it is an error, not a crash.
  const isPageShaped = answer === null || Array.isArray(answer.results);
  const data = isPageShaped ? answer : null;
  const error = requestError ?? (isPageShaped ? null : serverErrorMessage(null));

  const familyName = families?.find((family) => String(family.id) === searchParams.get('family'))?.name;
  const title = familyName ?? 'Tutte le inquadrature';
  useDocumentTitle(title);

  return (
    <>
      <header className="page-head">
        <p className="slate-label">Catalogo</p>
        <h1>{title}</h1>
        <p className="text-secondary" aria-live="polite">{data !== null && `${data.total} risultati`}</p>
      </header>

      <ShotFilters families={families ?? []} />

      {isLoading && data === null && <Loader />}
      {error && (
        <>
          <Alert type="danger">{error}</Alert>
          {query && <Link to="/shots" className="btn btn-outline-light">Rimuovi i filtri</Link>}
        </>
      )}
      {data !== null && data.results.length === 0 && (
        <p className="empty-state">Nessuna inquadratura con questi filtri.</p>
      )}
      {data !== null && (
        <>
          <ul className="shot-grid" aria-busy={isLoading}>
            {data.results.map((shot) => (
              <li key={shot.id}>
                <ShotCard shot={shot} />
              </li>
            ))}
          </ul>
          <Pagination page={data.page} pages={data.pages} />
        </>
      )}
    </>
  );
}
