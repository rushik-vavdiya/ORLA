import { z } from 'zod'
import { env } from '../../config/env.js'

// Only pictures from our own Cloudinary account may go into an email
const CLOUDINARY_PREFIX = `https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/image/upload/`

const image = z.object({
  url: z.string().max(500).refine(url => url.startsWith(CLOUDINARY_PREFIX), 'Upload the image first'),
  alt: z.string().trim().max(150).default('')
}).strict()

const buttonUrl = z.union([
  z.literal(''),
  z.url({ protocol: /^https?$/, error: 'Button link must start with http:// or https://' }).max(500)
])

const fields = {
  heading: z.string().trim().max(150).default(''),
  images: z.array(image).max(6, 'At most 6 images').default([]),
  buttonText: z.string().trim().max(40).default(''),
  buttonUrl: buttonUrl.default('')
}

export const emailTemplateSchema = z.object({
  ...fields,
  name: z.string().trim().min(2, 'Give the template a name').max(100),
  subject: z.string().trim().min(1, 'Subject is required').max(150)
    .refine(subject => !/[\r\n]/.test(subject), 'Subject cannot contain line breaks'),
  message: z.string().trim().min(1, 'Message is required').max(10000)
}).strict().refine(
  data => Boolean(data.buttonText) === Boolean(data.buttonUrl),
  { message: 'Fill in both the button text and the button link, or neither', path: ['buttonUrl'] }
)

// The preview is drawn while the admin is still typing, so nothing is required
export const emailPreviewSchema = z.object({
  ...fields,
  subject: z.string().max(150).default(''),
  message: z.string().max(10000).default(''),
  // A half-typed link is left out of the preview instead of being an error
  buttonUrl: z.string().max(500).default('').transform(value => (buttonUrl.safeParse(value).success ? value : ''))
}).strict()

// Leave out "emails" to send to every subscriber
export const sendEmailSchema = z.object({
  emails: z.array(z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address')))
    .min(1, 'Choose at least one email')
    .max(500, 'Choose at most 500 emails')
    .optional()
}).strict()

export const templateIdSchema = z.object({
  templateId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid template ID')
}).strict()
