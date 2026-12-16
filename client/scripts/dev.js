// Starts the apps together. Open the customer address for all of them:
// / = customer, /seller, /admin, /delivery
import { createServer } from 'vite'

for (const app of ['seller', 'admin', 'delivery', 'customer']) {
  const server = await createServer({ configFile: `apps/${app}/vite.config.js` })
  await server.listen()
  if (app === 'customer') server.printUrls()
}
