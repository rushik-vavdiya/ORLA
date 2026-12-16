import Newsletter from './newsletter.model.js'

export const createNewsletterSignup = async email => {
  const signup = await Newsletter.create({ email: email })

  return signup
}

// Newest first
export const getAllNewsletterSignups = async () => {
  const signups = await Newsletter.find().sort({ createdAt: -1 }).lean()

  return signups
}
