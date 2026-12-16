import mongoose from 'mongoose'

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    alt: { type: String, trim: true, maxlength: 150, default: '' }
  },
  { _id: false }
)

const emailTemplateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    subject: { type: String, required: true, trim: true, maxlength: 150 },
    heading: { type: String, trim: true, maxlength: 150, default: '' },
    message: { type: String, required: true, trim: true, maxlength: 10000 },
    images: { type: [imageSchema], default: [] },
    buttonText: { type: String, trim: true, maxlength: 40, default: '' },
    buttonUrl: { type: String, trim: true, maxlength: 500, default: '' },
    lastSentAt: { type: Date, default: null }
  },
  { timestamps: true }
)

const EmailTemplate = mongoose.model('EmailTemplate', emailTemplateSchema)

export default EmailTemplate
