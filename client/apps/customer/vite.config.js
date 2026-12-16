import { defineConfig } from 'vite'
import { appConfig, ports } from '../../vite.shared.js'

// Send /seller, /admin and /delivery to their own dev servers
const toApp = name => ({
  [`^/${name}(/|\\?|$)`]: {
    target: `http://localhost:${ports[name]}`,
    ws: true,
    rewrite: path => path.replace(new RegExp(`^/${name}(?=\\?|$)`), `/${name}/`),
  },
})

// Same job for `npm run preview`, which serves the built files
const previewApps = {
  name: 'orla-preview-apps',
  configurePreviewServer(server) {
    server.middlewares.use((req, res, next) => {
      const match = req.url.match(/^\/(seller|admin|delivery)(\/[^.?]*)?(\?.*)?$/)
      if (match) req.url = `/${match[1]}/index.html`
      next()
    })
  },
}

export default defineConfig(
  appConfig('customer', {
    proxy: { ...toApp('seller'), ...toApp('admin'), ...toApp('delivery') },
    plugins: [previewApps],
  })
)
