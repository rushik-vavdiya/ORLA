// Builds all apps into dist/, dist/seller/, dist/admin/ and dist/delivery/
import { build } from 'vite'

for (const app of ['customer', 'seller', 'admin', 'delivery']) {
  await build({ configFile: `apps/${app}/vite.config.js` })
}
