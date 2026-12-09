import { Link } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import Loader from '../components/ui/Loader.jsx';

// Reserved area, not linked from the menu: the owner knows the address.
// The login form itself is Auth0's page: here there is only the button that leads there.
export default function LoginPage() {
  const { isLoading, isAuthenticated, loginWithRedirect } = useAuth0();
  useDocumentTitle('Area riservata');

  if (isLoading) return <Loader />;

  return (
    <section className="not-found">
      <p className="slate-label">Area riservata</p>
      {isAuthenticated ? (
        <>
          <h1>Ha già effettuato l’accesso.</h1>
          <p>Può aggiungere, modificare ed eliminare le inquadrature.</p>
          <Link to="/shots" className="btn btn-outline-light">Vai al catalogo</Link>
        </>
      ) : (
        <>
          <h1>Solo il proprietario modifica l’atlante.</h1>
          <p>L’accesso passa da Auth0: email e password non arrivano a questo sito.</p>
          <button type="button" className="btn btn-warning" onClick={() => loginWithRedirect()}>Accedi</button>
        </>
      )}
    </section>
  );
}
