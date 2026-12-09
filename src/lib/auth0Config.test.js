import { describe, expect, test } from 'vitest';
import { readAuth0Config } from './auth0Config.js';

const COMPLETE = {
  VITE_AUTH0_DOMAIN: 'example.eu.auth0.com',
  VITE_AUTH0_CLIENT_ID: 'client-id',
  VITE_AUTH0_AUDIENCE: 'https://shot-atlas-api',
};

describe('readAuth0Config', () => {
  test('returns the three Auth0 settings', () => {
    expect(readAuth0Config(COMPLETE)).toEqual({
      domain: 'example.eu.auth0.com',
      clientId: 'client-id',
      audience: 'https://shot-atlas-api',
    });
  });

  test('names every missing key, so the fix is obvious', () => {
    expect(() => readAuth0Config({ VITE_AUTH0_DOMAIN: 'example.eu.auth0.com' }))
      .toThrow('VITE_AUTH0_CLIENT_ID, VITE_AUTH0_AUDIENCE');
  });

  test('a value made only of spaces counts as missing', () => {
    expect(() => readAuth0Config({ ...COMPLETE, VITE_AUTH0_DOMAIN: '  ' })).toThrow('VITE_AUTH0_DOMAIN');
  });
});
