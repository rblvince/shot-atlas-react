import { useState } from 'react';
import { API_URL } from '../../lib/api.js';
import { frameSrcSet, frameUrl, isPixelFrame } from '../../lib/shots.js';

// A card is one column on a phone, about 24rem in the grid; the detail page shows it larger.
const CARD_SIZES = '(max-width: 640px) 100vw, 24rem';

// The still of a shot (640×360): pixel-art from the atlas or an uploaded photo, or a placeholder when `frame` is empty or the file is missing.
// In a card the title already names the shot, so the image is decorative (alt="").
export default function ShotFrame({ frame, name, isDecorative = false }) {
  const src = frameUrl(frame, API_URL);
  const srcSet = frameSrcSet(frame, API_URL);
  const [failedSrc, setFailedSrc] = useState(null);

  if (src === null || src === failedSrc) {
    return (
      <div className="shot-frame frame-placeholder" role="img" aria-label="Fotogramma non ancora disponibile">
        <span>Nessun fotogramma</span>
      </div>
    );
  }

  return (
    <img
      className={`shot-frame ${isPixelFrame(frame) ? 'frame-pixel' : 'frame-photo'}`}
      src={src}
      srcSet={srcSet ?? undefined}
      sizes={srcSet ? CARD_SIZES : undefined}
      alt={isDecorative ? '' : `Fotogramma: ${name}`}
      width={640}
      height={360}
      loading="lazy"
      onError={() => setFailedSrc(src)}
    />
  );
}
