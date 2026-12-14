// The API the journeys run against: a few families and shots, answered by page.route.
import { E2E_API } from '../playwright.config.js';

const INQUADRATURA = { id: 6, name: 'Inquadratura', color: '#e8b04a' };
const MOVIMENTO = { id: 8, name: 'Movimento', color: '#6fc3a0' };
const FAMILIES = [
  { ...INQUADRATURA, _count: { shots: 2 } },
  { ...MOVIMENTO, _count: { shots: 1 } },
];
const shot = (id, name, emotion, family) => ({
  id, name, emotion, family, frame: null, equipment: 'GIMBAL',
  description: `${name}: la descrizione.`, phoneTip: 'Avvicinati.',
});
const SHOTS = [
  shot(21, 'Primo piano', 'Intimità', INQUADRATURA),
  shot(22, 'Campo lungo', 'Solitudine', INQUADRATURA),
  shot(30, 'Carrellata', 'Scoperta', MOVIMENTO),
];
const list = (results) => ({ page: 1, pages: 1, total: results.length, results });

function answer(url) {
  const { pathname, searchParams } = new URL(url);
  if (pathname === '/families') return [200, FAMILIES];
  const detail = pathname.match(/^\/shots\/(\d+)$/);
  if (detail) {
    const found = SHOTS.find((s) => s.id === Number(detail[1]));
    return found ? [200, found] : [404, { error: 'Shot not found', status: 404 }];
  }
  if (pathname === '/shots') {
    const family = Number(searchParams.get('family'));
    const q = (searchParams.get('q') ?? '').toLowerCase();
    return [200, list(SHOTS.filter((s) => (!family || s.family.id === family) && s.name.toLowerCase().includes(q)))];
  }
  return [404, { error: 'Not found', status: 404 }];
}

export async function useFakeApi(page) {
  await page.route(`${E2E_API}/**`, (route) => {
    const [status, body] = answer(route.request().url());
    return route.fulfill({ status, json: body, headers: { 'Access-Control-Allow-Origin': '*' } });
  });
  // No login in these journeys: nothing may leave for the identity provider.
  await page.route(/auth0\.com/, (route) => route.abort());
}
