import { useCallback, useEffect, useState } from 'react';
import { API_URL } from '../lib/api.js';
import { readJson, serverErrorMessage } from '../lib/shots.js';

// GET a path of the API: data, loader, error and HTTP status in one place
// (the "useFetch" improvement suggested in the course, guide f11).
// When the path changes, the old data stays on screen until the new data arrives.
// reload() asks again for the same path (the "Riprova" button).
export default function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, status: null, isLoading: true });
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((current) => current + 1), []);

  useEffect(() => {
    let ignore = false;
    async function load() {
      setState((current) => ({ ...current, error: null, status: null, isLoading: true }));
      try {
        const response = await fetch(`${API_URL}${path}`);
        // An HTML error page has no JSON body: keep the status anyway (a 404 must still become /404).
        const data = await readJson(response);
        if (ignore) return;
        const isOk = response.ok && data !== null;
        setState({
          data: isOk ? data : null,
          error: isOk ? null : serverErrorMessage(data),
          status: response.status,
          isLoading: false,
        });
      } catch {
        if (!ignore) setState({ data: null, error: serverErrorMessage(null), status: null, isLoading: false });
      }
    }
    load();
    return () => { ignore = true; };
  }, [path, attempt]);

  return { ...state, reload };
}
