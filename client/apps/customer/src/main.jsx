import { startApp } from '@shared/startApp.jsx'
import { enablePublicCache } from '@shared/api/client.js'
import App from './App.jsx'

enablePublicCache()
startApp(App)
