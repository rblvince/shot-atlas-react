// Pure helpers for the shots pages: query string, form fields, payload and error messages.
// No React and no fetch here, so every function is easy to test.

// Same values as the Prisma enum Equipment in webapp-express, with an Italian label.
export const EQUIPMENT = [
  { value: 'NONE', label: 'Solo telefono' },
  { value: 'TRIPOD', label: 'Treppiede' },
  { value: 'GIMBAL', label: 'Gimbal' },
  { value: 'SLIDER', label: 'Slider' },
  { value: 'DRONE', label: 'Drone' },
];

export const equipmentLabel = (value) =>
  EQUIPMENT.find((item) => item.value === value)?.label ?? value;

// The form state: the same fields that parseShotBody accepts in the backend.
export const EMPTY_SHOT = {
  name: '',
  description: '',
  emotion: '',
  phoneTip: '',
  equipment: 'NONE',
  frame: '',
  familyId: '',
};

const TEXT_FIELDS = ['name', 'description', 'emotion', 'phoneTip'];
const FILTER_KEYS = ['family', 'equipment', 'page'];

// Field names as the user reads them in the form.
const FIELD_LABELS = {
  name: 'Nome',
  description: 'Descrizione',
  emotion: 'Emozione',
  phoneTip: 'Consiglio per il telefono',
  equipment: 'Attrezzatura',
  frame: 'Fotogramma',
  familyId: 'Famiglia',
};

const GENERIC_ERROR = 'Qualcosa è andato storto. Riprova più tardi.';

/** Query string for GET /shots: only the filters the API knows, never empty values. */
export function buildShotsQuery(searchParams) {
  const query = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = searchParams.get(key);
    if (value) query.set(key, value);
  }
  return query.toString();
}

/** A copy of the URL params with one filter changed; a new filter starts again from page 1. */
export function withFilter(searchParams, key, value) {
  const next = new URLSearchParams(searchParams);
  if (value) next.set(key, value);
  else next.delete(key);
  if (key !== 'page') next.delete('page');
  return next;
}

/**
 * Absolute address of a frame, or null when there is no frame or it would point outside the API host.
 * `frame` is free text in the form, so it is resolved as a path of the API, never concatenated:
 * "//evil.com/x.png", "https://…", "javascript:…" and "data:…" are rejected.
 */
export function frameUrl(frame, apiUrl) {
  if (typeof frame !== 'string' || frame.trim() === '') return null;
  const path = frame.trim();
  if (!path.startsWith('/') || path.startsWith('//')) return null;
  const api = new URL(apiUrl);
  const url = new URL(path, api);
  return url.origin === api.origin ? url.href : null;
}

/** Form fields from a shot of GET /shots/:id: pick the fields, never spread the whole response. */
export function shotToFields(shot) {
  return {
    name: shot.name,
    description: shot.description,
    emotion: shot.emotion,
    phoneTip: shot.phoneTip,
    equipment: shot.equipment,
    frame: shot.frame ?? '',
    familyId: shot.family.id,
  };
}

/** Body for POST/PATCH: trimmed text, familyId as a number, empty frame as null. */
export function toShotPayload(fields) {
  const text = Object.fromEntries(TEXT_FIELDS.map((key) => [key, fields[key].trim()]));
  const frame = fields.frame.trim();
  return {
    ...text,
    equipment: fields.equipment,
    frame: frame === '' ? null : frame,
    familyId: Number(fields.familyId),
  };
}

/** A message for the user from the API error body ({ error, status }). */
export function serverErrorMessage(body) {
  if (!body?.error) return GENERIC_ERROR;
  if (body.status === 409) return 'Esiste già un’inquadratura con questo nome.';

  const field = body.error.match(/^Invalid (\w+)$/)?.[1];
  if (field && FIELD_LABELS[field]) return `Il campo «${FIELD_LABELS[field]}» non è valido.`;
  return body.error;
}

/** Body of a fetch response as JSON, or null when there is none (204) or it is not JSON (an HTML error page). */
export async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}
