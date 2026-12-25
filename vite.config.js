import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))

// Dev parity with Cloudflare static-assets html_handling: /card -> card.html, /staff -> staff.html.
const prettyUrls = () => ({
  name: 'pretty-urls',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const [path, query] = req.url.split('?')
      if (path === '/card' || path === '/staff') req.url = `${path}.html${query ? `?${query}` : ''}`
      next()
    })
  },
})

export default defineConfig({
  plugins: [react(), prettyUrls()],
  // `npm run dev` serves the UI; the API Worker runs in `npm run dev:api` (wrangler dev, port 8788).
  server: { proxy: { '/api': 'http://localhost:8788' } },
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        card: resolve(root, 'card.html'),
        staff: resolve(root, 'staff.html'),
      },
    },
  },
})
