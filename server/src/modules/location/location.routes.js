import { Router } from 'express'
import { validate } from '../../middlewares/validate.middleware.js'
import { listCityAreasController } from './location.controller.js'
import { cityAreasSchema } from './location.validation.js'

const router = Router()

router.get('/areas', validate(cityAreasSchema, 'query'), listCityAreasController)

export default router
