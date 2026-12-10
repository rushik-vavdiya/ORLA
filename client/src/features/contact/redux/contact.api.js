import { Api } from '../../../app/api.js'

export const submitContactMessage = contactData =>
  Api.post('/contacts', contactData)

export const getContactMessages = () => Api.get('/contacts')
