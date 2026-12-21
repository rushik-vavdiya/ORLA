// TEMPORARY (auth test only, delete after): customer app on 5190 -> test API on 5098
import config from './apps/customer/vite.config.js'
const api = 'http://localhost:5098'
for (const key of Object.keys(config.server.proxy)) {
  if (config.server.proxy[key].target === 'http://localhost:5000') config.server.proxy[key].target = api
}
config.server.port = 5190
config.server.strictPort = true
config.cacheDir = config.cacheDir + '-authtest'
export default config
