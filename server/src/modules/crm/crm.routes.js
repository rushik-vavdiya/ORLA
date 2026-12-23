import { Router } from 'express'
import { z } from 'zod'
import { authenticate, authorizeRoles } from '../../middlewares/auth.middleware.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendResponse } from '../../utils/sendResponse.js'
import { ApiError } from '../../utils/ApiError.js'
import { cleanBaseUrl, deleteConnection, readConnection, saveConnection, testCrmKey } from './crm.config.js'
import { configureCrm, crmSource, crmStats } from './crm.service.js'

const router = Router()
router.use(authenticate, authorizeRoles('admin'))

const status = async () => {
  const saved = await readConnection().catch(() => null)
  const src = crmSource()
  return {
    connected: src !== 'none',
    source: src,
    workspaceName: saved?.workspaceName || '',
    keyHint: saved?.keyHint || (src === 'env' ? 'set in server .env' : ''),
    baseUrl: saved?.baseUrl || process.env.CRM_BASE_URL || '',
    connectedAt: saved?.connectedAt || null,
    queue: crmStats()
  }
}

router.get('/', asyncHandler(async (req, res) => sendResponse(req, res, 200, 'CRM connection', await status())))

const connectSchema = z.object({
  apiKey: z.string().trim().regex(/^orla_live_[a-z0-9]{8}_\S+$/i, 'That does not look like a CRM secret key (it starts with orla_live_).'),
  baseUrl: z.string().trim().min(3, 'Enter the CRM address.')
})

router.put('/', asyncHandler(async (req, res) => {
  const parsed = connectSchema.safeParse(req.body)
  if (!parsed.success) throw new ApiError(422, parsed.error.issues[0].message)
  let baseUrl
  try { baseUrl = cleanBaseUrl(parsed.data.baseUrl) } catch { throw new ApiError(422, 'That CRM address is not a valid web address.') }
  let me
  try { me = await testCrmKey(parsed.data.apiKey, baseUrl) } catch (e) { throw new ApiError(422, e.message) }
  await saveConnection({ apiKey: parsed.data.apiKey, baseUrl, workspaceName: me.workspaceName })
  configureCrm({ apiKey: parsed.data.apiKey, baseUrl }, 'admin')
  return sendResponse(req, res, 200, 'Connected to the CRM', await status())
}))

router.post('/test', asyncHandler(async (req, res) => {
  const saved = await readConnection()
  if (!saved) throw new ApiError(400, 'No saved CRM connection to test.')
  try { const me = await testCrmKey(saved.apiKey, saved.baseUrl); return sendResponse(req, res, 200, 'Connection works', me) } catch (e) { throw new ApiError(422, e.message) }
}))

router.delete('/', asyncHandler(async (req, res) => {
  await deleteConnection()
  configureCrm(null)
  if (process.env.CRM_API_KEY) configureCrm({ apiKey: process.env.CRM_API_KEY, baseUrl: process.env.CRM_BASE_URL }, 'env')
  return sendResponse(req, res, 200, 'Disconnected from the CRM', await status())
}))

export default router
