import Contact from './contact.model.js'

export const createContact = async contactData => {
  const contact = await Contact.create(contactData)

  return contact
}

// Newest first
export const getAllContacts = async () => {
  const contacts = await Contact.find().sort({ createdAt: -1 }).lean()

  return contacts
}
