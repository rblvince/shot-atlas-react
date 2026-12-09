// Auth0 settings from .env (VITE_ prefix: Vite exposes only those). They are not secrets:
// they end up in the browser bundle. Checked once at startup: a missing key would otherwise
// surface much later as an obscure Auth0 error on the login page.
const KEYS = { domain: 'VITE_AUTH0_DOMAIN', clientId: 'VITE_AUTH0_CLIENT_ID', audience: 'VITE_AUTH0_AUDIENCE' };

export function readAuth0Config(env) {
  const read = (name) => env[name]?.trim();
  const missing = Object.values(KEYS).filter((name) => !read(name));
  if (missing.length > 0) throw new Error(`Missing Auth0 settings in .env: ${missing.join(', ')}`);
  return Object.fromEntries(Object.entries(KEYS).map(([field, name]) => [field, read(name)]));
}
