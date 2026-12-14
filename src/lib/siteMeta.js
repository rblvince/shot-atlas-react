// Link previews (WhatsApp, Telegram, social networks) need absolute URLs for og:image and og:url.
// The public address is known only at deploy time (VITE_SITE_URL), so vite.config.js injects
// these tags at build time; without a valid address it adds none rather than broken ones.

const escapeAttr = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/**
 * @param {string | undefined} siteUrl the public address of the frontend, e.g. https://atlante.example
 * @returns {string} the og:url, og:image and canonical tags, or '' when the address is missing or not http(s)
 */
export function siteUrlTags(siteUrl) {
  if (!siteUrl) return '';
  let url;
  try {
    url = new URL(siteUrl);
  } catch {
    return '';
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
  // Origin and folder only: a query or a fragment in the address must not end up inside og:image.
  const base = escapeAttr(`${url.origin}${url.pathname}`.replace(/\/+$/, ''));
  return [
    `<meta property="og:url" content="${base}/">`,
    `<meta property="og:image" content="${base}/og.jpg">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<link rel="canonical" href="${base}/">`,
  ].join('\n    ');
}
