import { vi } from 'vitest';

// Fake @auth0/auth0-react for the tests: by default the owner is logged in.
// A test changes the session with setAuth0({ isAuthenticated: false }) and so on.
export const TEST_TOKEN = 'test-access-token';

function ownerSession() {
  return {
    isLoading: false,
    isAuthenticated: true,
    user: { name: 'Proprietario' },
    loginWithRedirect: vi.fn(),
    logout: vi.fn(),
    getAccessTokenSilently: vi.fn(async () => TEST_TOKEN),
  };
}

let session = ownerSession();

export const auth0Session = () => session;
export function setAuth0(changes) {
  session = { ...session, ...changes };
}
export function resetAuth0() {
  session = ownerSession();
}
