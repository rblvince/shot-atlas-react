import { useCallback } from 'react';
import { useAuth0 } from '@auth0/auth0-react';

// OAuth codes that mean "this session cannot give a token any more": the user must log in again.
const SESSION_OVER = new Set([
  'login_required', 'consent_required', 'interaction_required', 'missing_refresh_token', 'invalid_grant',
]);

// Returns a function that gives the header for the API writes: { Authorization: 'Bearer <JWT>' }.
// Auth0 renews the token when needed. If the session is over the function returns null, and the
// caller asks the user to log in again; any other failure (Auth0 unreachable, network down) is
// thrown, so the caller reports it as such instead of blaming the session.
export default function useAuthHeader() {
  const { getAccessTokenSilently } = useAuth0();
  return useCallback(async () => {
    try {
      const token = await getAccessTokenSilently();
      return { Authorization: `Bearer ${token}` };
    } catch (error) {
      if (SESSION_OVER.has(error?.error)) return null;
      throw error;
    }
  }, [getAccessTokenSilently]);
}
