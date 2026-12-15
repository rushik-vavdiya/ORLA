// Builds all apps into dist/, dist/seller/ and dist/admin/
import { build } from 'vite'

for (const app of ['customer', 'seller', 'admin']) {
  await build({ configFile: `apps/${app}/vite.config.js` })
}
