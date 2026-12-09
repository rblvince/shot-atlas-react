import { useCallback } from 'react';
import { useAuth0 } from '@auth0/auth0-react';

// Returns a function that gives the header for the API writes: { Authorization: 'Bearer <JWT>' }.
// Auth0 renews the token when needed; if it cannot (session expired, logged out) the function
// returns null, and the caller asks the user to log in again instead of sending a doomed request.
export default function useAuthHeader() {
  const { getAccessTokenSilently } = useAuth0();
  return useCallback(async () => {
    try {
      const token = await getAccessTokenSilently();
      return { Authorization: `Bearer ${token}` };
    } catch {
      return null;
    }
  }, [getAccessTokenSilently]);
}
