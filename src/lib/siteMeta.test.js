// @vitest-environment node
// Reads index.html from disk: node, not jsdom, so import.meta.url is a file URL.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { siteUrlTags } from './siteMeta.js';

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const meta = (attr, name) => html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]+)"`))?.[1];

describe('index.html', () => {
  test('describes the atlas for search engines', () => {
    expect(meta('name', 'description')).toMatch(/inquadrature/i);
  });

  test('gives shared links a title, a description and a large card', () => {
    expect(meta('property', 'og:title')).toBe('Atlante delle inquadrature');
    expect(meta('property', 'og:description')).toBeTruthy();
    expect(meta('property', 'og:type')).toBe('website');
    expect(meta('property', 'og:locale')).toBe('it_IT');
    expect(meta('name', 'twitter:card')).toBe('summary_large_image');
  });

  test('ships the preview image it points to', () => {
    expect(() => readFileSync(new URL('../../public/og.jpg', import.meta.url))).not.toThrow();
  });
});

describe('siteUrlTags', () => {
  test('gives the absolute address of the page and of the preview image', () => {
    const tags = siteUrlTags('https://atlante.example');
    expect(tags).toContain('<meta property="og:url" content="https://atlante.example/">');
    expect(tags).toContain('<meta property="og:image" content="https://atlante.example/og.jpg">');
    expect(tags).toContain('<link rel="canonical" href="https://atlante.example/">');
  });

  test('ignores a trailing slash', () => {
    expect(siteUrlTags('https://atlante.example/')).toContain('content="https://atlante.example/og.jpg"');
  });

  test('keeps a sub-folder but drops the query and the fragment of the address', () => {
    const tags = siteUrlTags('https://atlante.example/app/?utm=1#top');
    expect(tags).toContain('content="https://atlante.example/app/og.jpg"');
    expect(tags).toContain('href="https://atlante.example/app/"');
    expect(tags).not.toContain('utm');
  });

  test('adds nothing without an address: a relative og:image is useless to link previews', () => {
    expect(siteUrlTags(undefined)).toBe('');
    expect(siteUrlTags('')).toBe('');
  });

  test('refuses an address that is not http(s)', () => {
    expect(siteUrlTags('javascript:alert(1)')).toBe('');
    expect(siteUrlTags('not a url')).toBe('');
  });

  test('escapes quotes so the address cannot break out of the attribute', () => {
    expect(siteUrlTags('https://atlante.example/a"b')).not.toContain('a"b');
  });
});
