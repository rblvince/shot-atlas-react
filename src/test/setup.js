import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { auth0Session, resetAuth0 } from './auth0.js';

// No real Auth0 in tests: the hook reads the fake session, the provider just renders its children.
vi.mock('@auth0/auth0-react', () => ({
  useAuth0: () => auth0Session(),
  Auth0Provider: ({ children }) => children,
}));

afterEach(() => {
  cleanup();
  resetAuth0();
});
