import { renderHook } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import useAuthHeader from './useAuthHeader.js';
import { TEST_TOKEN, auth0Error, setAuth0 } from '../test/auth0.js';

describe('useAuthHeader', () => {
  test('gives the Bearer header for the API writes', async () => {
    const { result } = renderHook(() => useAuthHeader());
    await expect(result.current()).resolves.toEqual({ Authorization: `Bearer ${TEST_TOKEN}` });
  });

  test.each(['login_required', 'consent_required', 'interaction_required', 'missing_refresh_token', 'invalid_grant'])(
    'returns null when the session is over (%s): the user must log in again',
    async (code) => {
      setAuth0({ getAccessTokenSilently: vi.fn(async () => { throw auth0Error(code); }) });
      const { result } = renderHook(() => useAuthHeader());
      await expect(result.current()).resolves.toBeNull();
    },
  );

  test('lets other failures through (e.g. Auth0 unreachable): they are not a session problem', async () => {
    setAuth0({ getAccessTokenSilently: vi.fn(async () => { throw new TypeError('Failed to fetch'); }) });
    const { result } = renderHook(() => useAuthHeader());
    await expect(result.current()).rejects.toThrow('Failed to fetch');
  });
});
