import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Settings used by every app. Opened from one address (the customer app
// forwards /seller, /admin and /delivery), so login and cookies are shared.
const clientDir = fileURLToPath(new URL('.', import.meta.url))

const basePort = Number(process.env.PORT_BASE) || 5173
export const ports = {
  customer: basePort,
  seller: basePort + 1,
  admin: basePort + 2,
  delivery: basePort + 3
}

const apiProxy = {
  '/api': {
    target: 'http://localhost:5000',
    changeOrigin: true,
  },
  '/robots.txt': {
    target: 'http://localhost:5000',
    changeOrigin: true,
    rewrite: () => '/api/v1/seo/robots.txt'
  },
  '/sitemap.xml': {
    target: 'http://localhost:5000',
    changeOrigin: true,
    rewrite: () => '/api/v1/seo/sitemap.xml'
  },
  '/sitemap-static.xml': {
    target: 'http://localhost:5000',
    changeOrigin: true,
    rewrite: () => '/api/v1/seo/sitemap-static.xml'
  },
  '/sitemap-products-': {
    target: 'http://localhost:5000',
    changeOrigin: true,
    rewrite: path => `/api/v1/seo${path}`
  },
  // Country flags from Express: /flags/in.svg
  '/flags': {
    target: 'http://localhost:5000',
    changeOrigin: true,
  },
  // Live updates (Socket.IO) use a web socket on the same backend
  '/socket.io': {
    target: 'http://localhost:5000',
    changeOrigin: true,
    ws: true,
  },
}

export const appConfig = (app, { base = '/', proxy = {}, plugins = [] } = {}) => ({
  root: `${clientDir}apps/${app}`,
  base,
  envDir: clientDir,
  cacheDir: `${clientDir}node_modules/.vite/${app}`,
  plugins: [react(), tailwindcss(), ...plugins],
  resolve: {
    alias: { '@shared': `${clientDir}shared` },
  },
  server: {
    port: ports[app],
    strictPort: app !== 'customer',
    fs: { allow: [clientDir] },
    proxy: { ...apiProxy, ...proxy },
  },
  preview: { proxy: apiProxy },
  build: {
    target: 'es2022',
    cssMinify: true,
    reportCompressedSize: false,
    outDir: `${clientDir}dist${base}`,
    // The customer app is built first and clears dist/; the others go inside it
    emptyOutDir: true,
    rolldownOptions: {
      output: {
        // Libraries change rarely, so returning visitors keep them cached
        codeSplitting: {
          groups: [
            { name: 'motion', test: /node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/ },
            { name: 'charts', test: /node_modules[\\/](recharts|d3-[a-z-]+|victory-vendor)[\\/]/ },
            { name: 'vendor', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|react-redux|@reduxjs|axios|scheduler)[\\/]/ }
          ],
        },
      },
    },
  },
})
