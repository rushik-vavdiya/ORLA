import nodemailer from 'nodemailer'
import { env } from '../../config/env.js'
import { logger } from '../../config/logger.js'
import { ApiError } from '../../utils/ApiError.js'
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

// Every subscriber address once, however often it was signed up
export const getSubscriberEmails = async () => {
  const recipients = await Newsletter.find().select('email').lean()

  return [
    ...new Set(
      recipients
        .map(signup => signup.email?.trim().toLowerCase())
        .filter(Boolean)
    )
  ]
}

// Sends one email to each address separately, so nobody sees the others
export const deliverEmail = async (emails, content) => {
  const requiredMailSettings = [
    env.MAIL_HOST,
    env.MAIL_PORT,
    env.MAIL_PASSWORD,
    env.MAIL_FROM_EMAIL
  ]

  if (requiredMailSettings.some(setting => !setting)) {
    throw new ApiError(503, 'Email delivery is not configured')
  }

  if (emails.length === 0) {
    throw new ApiError(400, 'There are no newsletter subscribers to email')
  }

  const transporter = nodemailer.createTransport({
    host: env.MAIL_HOST,
    port: env.MAIL_PORT,
    secure: env.MAIL_PORT === 465,
    auth: {
      user: env.MAIL_FROM_EMAIL,
      pass: env.MAIL_PASSWORD
    }
  })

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
