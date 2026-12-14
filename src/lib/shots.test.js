import { describe, expect, test } from 'vitest';
import {
  buildShotsQuery,
  withFilter,
  frameUrl,
  searchPath,
  frameSrcSet,
  checkFrameFile,
  isPixelFrame,
  FRAME_MAX_BYTES,
  shotToFields,
  toShotPayload,
  serverErrorMessage,
  readJson,
  EMPTY_SHOT,
} from './shots.js';

describe('buildShotsQuery', () => {
  test('keeps only family, equipment and page, dropping empty values', () => {
    const params = new URLSearchParams('family=6&equipment=&page=2&foo=bar');
    expect(buildShotsQuery(params)).toBe('family=6&page=2');
  });

  test('returns an empty string when no filter is set', () => {
    expect(buildShotsQuery(new URLSearchParams())).toBe('');
  });
});

describe('withFilter', () => {
  test('sets the filter and resets the page, without touching the original', () => {
    const original = new URLSearchParams('family=6&page=3');
    const next = withFilter(original, 'equipment', 'DRONE');
    expect(next.toString()).toBe('family=6&equipment=DRONE');
    expect(original.toString()).toBe('family=6&page=3');
  });

  test('removes the filter when the value is empty', () => {
    const next = withFilter(new URLSearchParams('family=6&equipment=NONE'), 'family', '');
    expect(next.toString()).toBe('equipment=NONE');
  });

  test('keeps the other filters when changing page', () => {
    const next = withFilter(new URLSearchParams('family=6&page=1'), 'page', '2');
    expect(next.toString()).toBe('family=6&page=2');
  });
});

describe('frameUrl', () => {
  test('joins the API address and the frame path', () => {
    expect(frameUrl('/frames/primo-piano.png', 'http://localhost:3000')).toBe(
      'http://localhost:3000/frames/primo-piano.png',
    );
  });

  test.each([null, undefined, '', '   '])('returns null for an empty frame (%s)', (frame) => {
    expect(frameUrl(frame, 'http://localhost:3000')).toBeNull();
  });

  test.each(['//evil.com/x.png', 'https://evil.com/x.png', 'javascript:alert(1)', 'data:image/png;base64,AAAA'])(
    'returns null for a frame that would leave the API host (%s)',
    (frame) => {
      expect(frameUrl(frame, 'http://localhost:3000')).toBeNull();
    },
  );

  test('rejects a frame that is not a path of the API ("@host" would turn the API address into credentials)', () => {
    expect(frameUrl('@evil.com/x.png', 'http://localhost:3000')).toBeNull();
  });
});

describe('shotToFields', () => {
  test('picks only the form fields and takes familyId from the family object', () => {
    const shot = {
      id: 21, name: 'Primo piano', description: 'd', emotion: 'e', phoneTip: 't',
      equipment: 'NONE', frame: null, family: { id: 6, name: 'Inquadratura' }, createdAt: 'x',
    };
    expect(shotToFields(shot)).toEqual({
      name: 'Primo piano', description: 'd', emotion: 'e', phoneTip: 't',
      equipment: 'NONE', frame: '', frameCredit: '', familyId: 6,
    });
  });

  test('keeps the photo credit of the frame', () => {
    const shot = {
      name: 'n', description: 'd', emotion: 'e', phoneTip: 't', equipment: 'NONE',
      frame: '/frames/zoom.jpg', frameCredit: 'Burst · StockSnap · CC0', family: { id: 6 },
    };
    expect(shotToFields(shot).frameCredit).toBe('Burst · StockSnap · CC0');
  });
});

describe('toShotPayload', () => {
  test('trims text, turns familyId into a number and an empty frame into null', () => {
    const fields = { ...EMPTY_SHOT, name: '  Dolly  ', description: 'd', emotion: 'e', phoneTip: 't', familyId: '8', frame: '  ' };
    expect(toShotPayload(fields)).toEqual({
      name: 'Dolly', description: 'd', emotion: 'e', phoneTip: 't',
      equipment: 'NONE', frame: null, frameCredit: null, familyId: 8,
    });
  });

  test('trims the photo credit and keeps it when filled in', () => {
    const payload = toShotPayload({ ...EMPTY_SHOT, familyId: 6, frameCredit: '  Burst · CC0  ' });
    expect(payload.frameCredit).toBe('Burst · CC0');
  });

  test('keeps a non-empty frame path', () => {
    const payload = toShotPayload({ ...EMPTY_SHOT, familyId: 6, frame: '/frames/dettaglio.png' });
    expect(payload.frame).toBe('/frames/dettaglio.png');
  });
});

describe('serverErrorMessage', () => {
  test('asks to log in again on a 401', () => {
    expect(serverErrorMessage({ status: 401, error: 'Unauthorized' })).toMatch(/accedi di nuovo/i);
  });

  test('explains that this account cannot edit (403)', () => {
    expect(serverErrorMessage({ status: 403, error: 'Forbidden' })).toMatch(/non è autorizzato/);
  });

  test('asks to wait when writes are rate limited (429)', () => {
    expect(serverErrorMessage({ status: 429, error: 'Too many requests, try again later' })).toMatch(/riprova tra qualche minuto/);
  });

  test('explains a duplicate name (409)', () => {
    expect(serverErrorMessage({ status: 409, error: 'Shot name already exists' })).toBe(
      'Esiste già un’inquadratura con questo nome.',
    );
  });

  test('translates a field validation error (400)', () => {
    expect(serverErrorMessage({ status: 400, error: 'Invalid phoneTip' })).toBe(
      'Il campo «Consiglio per il telefono» non è valido.',
    );
  });

  test('falls back to the server message for other errors', () => {
    expect(serverErrorMessage({ status: 400, error: 'Invalid JSON body' })).toBe('Invalid JSON body');
  });

  test('has a generic message when the body is missing', () => {
    expect(serverErrorMessage(null)).toBe('Qualcosa è andato storto. Riprova più tardi.');
  });
});

describe('readJson', () => {
  test('returns the parsed body', async () => {
    expect(await readJson({ json: async () => ({ id: 1 }) })).toEqual({ id: 1 });
  });

  test('returns null when the body is not JSON', async () => {
    expect(await readJson({ json: async () => { throw new SyntaxError('Unexpected token <'); } })).toBeNull();
  });
});

describe('checkFrameFile', () => {
  const file = (type, size = 1000) => ({ type, size, name: 'frame' });

  test('accepts PNG, JPEG and WebP up to 2 MB', () => {
    expect(checkFrameFile(file('image/png'))).toBeNull();
    expect(checkFrameFile(file('image/jpeg'))).toBeNull();
    expect(checkFrameFile(file('image/webp', FRAME_MAX_BYTES))).toBeNull();
  });

  test('rejects other types and files over 2 MB with a message for the user', () => {
    expect(checkFrameFile(file('image/svg+xml'))).toMatch(/PNG, JPEG o WebP/);
    expect(checkFrameFile(file('application/pdf'))).toMatch(/PNG, JPEG o WebP/);
    expect(checkFrameFile(file('image/png', FRAME_MAX_BYTES + 1))).toMatch(/2 MB/);
  });
});

describe('isPixelFrame', () => {
  test('only the pixel-art frames of the atlas are pixelated', () => {
    expect(isPixelFrame('/frames/primo-piano.png')).toBe(true);
    expect(isPixelFrame('/frames/primo-piano.jpg')).toBe(false);
    expect(isPixelFrame('/uploads/7-0123456789abcdef.jpg')).toBe(false);
    expect(isPixelFrame(null)).toBe(false);
  });
});

describe('searchPath', () => {
  test('asks the API for every family with the trimmed text', () => {
    expect(searchPath('  carrello ')).toBe('/shots?q=carrello');
  });

  test('encodes the text', () => {
    expect(searchPath('campo & controcampo')).toBe('/shots?q=campo%20%26%20controcampo');
  });

  test('asks nothing under two letters, like the API', () => {
    expect(searchPath('')).toBeNull();
    expect(searchPath(' a ')).toBeNull();
  });

  test('cuts the text at the 50 letters the API accepts', () => {
    expect(searchPath('x'.repeat(80))).toBe(`/shots?q=${'x'.repeat(50)}`);
  });
});

describe('frameSrcSet', () => {
  const API = 'http://localhost:3000';

  test('offers the 640 px copy of an atlas photo next to the full one', () => {
    expect(frameSrcSet('/frames/primo-piano.jpg', API)).toBe(
      'http://localhost:3000/frames/640/primo-piano.jpg 640w, http://localhost:3000/frames/primo-piano.jpg 1280w',
    );
  });

  test('has nothing for pixel-art, uploads, empty or foreign frames', () => {
    expect(frameSrcSet('/frames/dettaglio.png', API)).toBeNull();
    expect(frameSrcSet('/uploads/7-0123456789abcdef.jpg', API)).toBeNull();
    expect(frameSrcSet('/frames/640/primo-piano.jpg', API)).toBeNull();
    expect(frameSrcSet('/frames/../uploads/x.jpg', API)).toBeNull();
    expect(frameSrcSet('https://evil.example/frames/x.jpg', API)).toBeNull();
    expect(frameSrcSet(null, API)).toBeNull();
  });
});
