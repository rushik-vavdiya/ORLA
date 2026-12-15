// Starts the three apps together. Open the customer address for all of them:
// /  = customer, /seller = seller, /admin = admin
import { createServer } from 'vite'

for (const app of ['seller', 'admin', 'customer']) {
  const server = await createServer({ configFile: `apps/${app}/vite.config.js` })
  await server.listen()
  if (app === 'customer') server.printUrls()
}
