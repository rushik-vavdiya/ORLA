import Newsletter from './newsletter.model.js'

export const createNewsletterSignup = email =>
  Newsletter.create({ email })

export const getAllNewsletterSignups = () =>
  Newsletter.find().sort({ createdAt: -1 }).lean()
