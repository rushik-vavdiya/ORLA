import Contact from './contact.model.js'

export const createContact = contactData => Contact.create(contactData)

export const getAllContacts = () =>
  Contact.find().sort({ createdAt: -1 }).lean()