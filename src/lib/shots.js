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
  frameCredit: '',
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
  frameCredit: 'Credito della foto',
  familyId: 'Famiglia',
};

const GENERIC_ERROR = 'Qualcosa è andato storto. Riprova più tardi.';
/** Shown when the session is missing or expired: no token, or a 401 from the API. */
export const SESSION_ERROR = 'La sessione è scaduta o manca: accedi di nuovo.';

// Same limits as the upload middleware in webapp-express (PUT /shots/:id/frame).
export const FRAME_MAX_BYTES = 2 * 1024 * 1024;
export const FRAME_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const FRAME_TYPE_ERROR = 'Il fotogramma deve essere un’immagine PNG, JPEG o WebP.';
const FRAME_SIZE_ERROR = 'Il fotogramma supera i 2 MB.';

// Upload errors of the API, in the user's language.
const KNOWN_ERRORS = {
  'Frame must be a PNG, JPEG or WebP image': FRAME_TYPE_ERROR,
  'Frame too large (max 2 MB)': FRAME_SIZE_ERROR,
  'Missing frame file': 'Il file del fotogramma non è arrivato al server.',
  'Invalid upload': 'Il file del fotogramma non è arrivato al server.',
  Unauthorized: SESSION_ERROR,
  Forbidden: 'Questo account non è autorizzato a modificare l’atlante.',
  'Too many requests, try again later': 'Troppe modifiche in poco tempo: riprova tra qualche minuto.',
};

/** Query string for GET /shots: only the filters the API knows, never empty values. */
export function buildShotsQuery(searchParams) {
  const query = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = searchParams.get(key);
    if (value) query.set(key, value);
  }
  return query.toString();
}

// The API answers 400 to a q shorter than 2 or longer than 50 letters.
const SEARCH_MIN = 2;
const SEARCH_MAX = 50;

/** GET path of a text search across every family, or null when the text is too short to ask. */
export function searchPath(text) {
  const query = text.trim().slice(0, SEARCH_MAX);
  return query.length < SEARCH_MIN ? null : `/shots?q=${encodeURIComponent(query)}`;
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
    frameCredit: shot.frameCredit ?? '',
    familyId: shot.family.id,
  };
}

const orNull = (value) => (value.trim() === '' ? null : value.trim());

/** Body for POST/PATCH: trimmed text, familyId as a number, empty frame and credit as null. */
export function toShotPayload(fields) {
  const text = Object.fromEntries(TEXT_FIELDS.map((key) => [key, fields[key].trim()]));
  return {
    ...text,
    equipment: fields.equipment,
    frame: orNull(fields.frame),
    frameCredit: orNull(fields.frameCredit ?? ''),
    familyId: Number(fields.familyId),
  };
}

/** A message for the user from the API error body ({ error, status }). */
export function serverErrorMessage(body) {
  if (!body?.error) return GENERIC_ERROR;
  if (body.status === 409) return 'Esiste già un’inquadratura con questo nome.';
  if (KNOWN_ERRORS[body.error]) return KNOWN_ERRORS[body.error];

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

/** A message when the chosen frame file cannot be uploaded, or null when it is fine. The server checks again. */
export function checkFrameFile(file) {
  if (!FRAME_TYPES.includes(file.type)) return FRAME_TYPE_ERROR;
  if (file.size > FRAME_MAX_BYTES) return FRAME_SIZE_ERROR;
  return null;
}

// The atlas photos (not the pixel-art, not the uploads) have a 640 px copy in /frames/640/.
const ATLAS_PHOTO = /^\/frames\/([a-z0-9-]+\.jpg)$/;

/** srcset of an atlas photo, its 640 px copy first; null for every other frame (they have one size only). */
export function frameSrcSet(frame, apiUrl) {
  const match = typeof frame === 'string' ? ATLAS_PHOTO.exec(frame.trim()) : null;
  if (!match) return null;
  const small = frameUrl(`/frames/640/${match[1]}`, apiUrl);
  const full = frameUrl(match[0], apiUrl);
  return `${small} 640w, ${full} 1280w`;
}

/** The pixel-art frames of the atlas are the PNGs in /frames: only those are drawn with hard pixels. */
export function isPixelFrame(frame) {
  return typeof frame === 'string' && frame.startsWith('/frames/') && frame.endsWith('.png');
}
