import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { siteUrlTags } from './src/lib/siteMeta.js'

// Link previews need absolute URLs: with VITE_SITE_URL set, og:url, og:image and canonical go in <head>.
const siteMeta = (siteUrl) => ({
  name: 'site-meta',
  transformIndexHtml: (html) => {
    const tags = siteUrlTags(siteUrl)
    return tags ? html.replace('</head>', () => `    ${tags}\n  </head>`) : html
  },
})

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), siteMeta(loadEnv(mode, process.cwd(), 'VITE_').VITE_SITE_URL)],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.js',
    exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**'],
  },
}))
