import nodemailer from 'nodemailer'
import { env } from '../../config/env.js'
import { logger } from '../../config/logger.js'
import { ApiError } from '../../utils/ApiError.js'
import Newsletter from './newsletter.model.js'

export const createNewsletterSignup = async email => {
  return Newsletter.create({ email })
}

export const getAllNewsletterSignups = async () => {
  return Newsletter.find().sort({ createdAt: -1 }).lean()
}

/** Unique subscriber emails, lowercase, for bulk send when no list is passed */
export const getSubscriberEmails = async () => {
  const signups = await Newsletter.find().select('email').lean()
  const uniqueEmails = new Set()

  for (const signup of signups) {
    const normalized = signup.email?.trim().toLowerCase()

    if (normalized) {
      uniqueEmails.add(normalized)
    }
  }

  return [...uniqueEmails]
}

const createMailTransporter = () => {
  return nodemailer.createTransport({
    host: env.MAIL_HOST,
    port: env.MAIL_PORT,
    secure: env.MAIL_PORT === 465,
    auth: {
      user: env.MAIL_FROM_EMAIL,
      pass: env.MAIL_PASSWORD
    }
  })
}

const isMailConfigured = () => {
  const required = [env.MAIL_HOST, env.MAIL_PORT, env.MAIL_PASSWORD, env.MAIL_FROM_EMAIL]

  for (const value of required) {
    if (!value) return false
  }

  return true
}

/**
 * Sends the same email to each address in its own message (BCC-style privacy).
 * content: { subject, text?, html? } — same shape nodemailer sendMail expects.
 */
export const deliverEmail = async (emails, content) => {
  if (!isMailConfigured()) {
    throw new ApiError(503, 'Email delivery is not configured')
  }

  if (emails.length === 0) {
    throw new ApiError(400, 'There are no newsletter subscribers to email')
  }

  const transporter = createMailTransporter()

  try {
    await transporter.verify()

    let sent = 0
    let failed = 0
    const from = {
      name: env.MAIL_FROM_NAME || 'ORLA',
      address: env.MAIL_FROM_EMAIL
    }

    for (const email of emails) {
      try {
        await transporter.sendMail({ ...content, from, to: email })
        sent += 1
      } catch (error) {
        failed += 1
        logger.error(
          { code: error.code, responseCode: error.responseCode },
          'Newsletter email delivery failed'
        )
      }
    }

    return { total: emails.length, sent, failed }
  } finally {
    transporter.close()
  }
}