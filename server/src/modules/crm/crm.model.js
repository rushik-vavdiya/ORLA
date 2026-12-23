import mongoose from 'mongoose'

// One document: how this store reaches the CRM. The key is stored encrypted.
const crmConnectionSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true },
    baseUrl: { type: String, required: true },
    apiKeyEnc: { type: String, required: true },
    keyHint: { type: String, default: '' },
    workspaceName: { type: String, default: '' },
    connectedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
)

export default mongoose.models.CrmConnection || mongoose.model('CrmConnection', crmConnectionSchema)
