import { useCallback, useEffect, useState } from 'react';
import { API_URL } from '../lib/api.js';
import { readJson, serverErrorMessage } from '../lib/shots.js';

// Hard stop on the pages read for one family: the ring is a dial, not an endless list.
const MAX_PAGES = 10;

// An error the API explained: its message is already in the user's language.
class ApiError extends Error {}

async function readPage(familyId, page, signal) {
  const response = await fetch(`${API_URL}/shots?family=${encodeURIComponent(familyId)}&page=${page}`, { signal });
  const body = await readJson(response);
  if (!response.ok || !Array.isArray(body?.results)) throw new ApiError(serverErrorMessage(body));
  return body;
}

// Every shot of one family, all pages of GET /shots in order: the stops of the viewfinder's ring.
// A null family asks nothing. The old stops stay until the new family has arrived;
// `familyId` says which family the stops on screen belong to.
export default function useFamilyShots(familyId) {
  const [state, setState] = useState({ familyId: null, shots: [], error: null, isLoading: familyId !== null });
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((current) => current + 1), []);

  useEffect(() => {
    if (familyId === null) return undefined;
    // Leaving a family (a held arrow key) cancels its requests instead of letting them run on.
    const controller = new AbortController();
    const ignore = () => controller.signal.aborted;
    async function load() {
      setState((current) => ({ ...current, error: null, isLoading: true }));
      try {
        const first = await readPage(familyId, 1, controller.signal);
        const pages = Math.min(Number(first.pages) || 1, MAX_PAGES);
        const rest = await Promise.all(Array.from({ length: pages - 1 }, (_, i) => readPage(familyId, i + 2, controller.signal)));
        if (!ignore()) setState({ familyId, shots: [first, ...rest].flatMap((page) => page.results), error: null, isLoading: false });
      } catch (error) {
        if (!ignore()) setState({ familyId, shots: [], error: error instanceof ApiError ? error.message : serverErrorMessage(null), isLoading: false });
      }
    }
    load();
    return () => controller.abort();
  }, [familyId, attempt]);

  return { ...state, reload };
}
