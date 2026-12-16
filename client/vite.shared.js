import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Settings used by all three apps. All apps are opened from one address
// (the customer app forwards /seller and /admin), so login and cookies are shared.
const clientDir = fileURLToPath(new URL('.', import.meta.url))

const basePort = Number(process.env.PORT_BASE) || 5173
export const ports = { customer: basePort, seller: basePort + 1, admin: basePort + 2 }

const apiProxy = {
  '/api': {
    target: 'http://localhost:5000',
    changeOrigin: true,
  },
  // Live chat (Socket.IO)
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
    outDir: `${clientDir}dist${base}`,
    // The customer app is built first and clears dist/; the others go inside it
    emptyOutDir: true,
  },
})
