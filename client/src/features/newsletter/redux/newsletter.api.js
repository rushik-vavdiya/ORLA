import { Api } from '../../../app/api.js'

export const createNewsletterSignup = email =>
  Api.post('/newsletter', { email })

export const getNewsletterSignups = () => Api.get('/newsletter')
