import { Api } from './client.js'

export const submitContactMessage = contactData =>
  Api.post('/contacts', contactData)

export const getContactMessages = () => Api.get('/contacts')

export const replyToContactMessage = (id, { subject, message }) =>
  Api.post(`/contacts/${id}/reply`, { subject, message })

export const getUnansweredContactCount = () => Api.get('/contacts/unanswered-count')
