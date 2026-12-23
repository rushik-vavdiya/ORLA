import crypto from 'node:crypto'
import CrmConnection from './crm.model.js'

const secret = () => crypto.createHash('sha256').update(String(process.env.JWT_ACCESS_SECRET)).digest()

export const encrypt = text => {
  const iv = crypto.randomBytes(12)
  const c = crypto.createCipheriv('aes-256-gcm', secret(), iv)
  const enc = Buffer.concat([c.update(text, 'utf8'), c.final()])
  return [iv, c.getAuthTag(), enc].map(b => b.toString('base64')).join('.')
}

export const decrypt = packed => {
  const [iv, tag, enc] = packed.split('.').map(p => Buffer.from(p, 'base64'))
  const d = crypto.createDecipheriv('aes-256-gcm', secret(), iv)
  d.setAuthTag(tag)
  return Buffer.concat([d.update(enc), d.final()]).toString('utf8')
}

export const cleanBaseUrl = input => {
  let url = String(input || '').trim().replace(/\/+$/, '').replace(/\/api\/crm(\/v1)?$/, '')
  if (!/^https?:\/\//i.test(url)) url = `${/^(localhost|127\.|\[::1\])/i.test(url) ? 'http' : 'https'}://${url}`
  new URL(url) // throws on garbage
  return url
}

/** Asks the CRM who this key belongs to. Throws an Error with a plain message the admin can act on. */
export const testCrmKey = async (apiKey, baseUrl) => {
  let res
  try {
    res = await fetch(`${baseUrl}/api/crm/v1/me`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(7000)
    })
  } catch {
    throw new Error('Could not reach the CRM at that address. Check the CRM address and that the CRM is running.')
  }
  if (res.status === 401) throw new Error('The CRM did not accept this key. It may be mistyped, revoked or expired.')
  if (!res.ok) throw new Error(`The CRM answered with an error (${res.status}).`)
  const body = await res.json().catch(() => ({}))
  const me = body.data ?? body
  return { workspaceName: me.tenant?.name || me.workspace?.name || me.workspace || '', scopes: me.scopes || [] }
}

export const readConnection = async () => {
  const doc = await CrmConnection.findOne({ key: 'main' }).lean()
  if (!doc) return null
  return { ...doc, apiKey: decrypt(doc.apiKeyEnc) }
}

export const saveConnection = async ({ apiKey, baseUrl, workspaceName }) =>
  CrmConnection.findOneAndUpdate(
    { key: 'main' },
    { baseUrl, apiKeyEnc: encrypt(apiKey), keyHint: `${apiKey.slice(0, 14)}…`, workspaceName, connectedAt: new Date() },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  )

export const deleteConnection = () => CrmConnection.deleteOne({ key: 'main' })
