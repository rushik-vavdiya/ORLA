import crypto from 'crypto'
import { createHash } from 'node:crypto'

export const generateOtp = () => String(crypto.randomInt(100000, 1000000))

export const hashOtp = otp =>
  createHash('sha256').update(String(otp)).digest('hex')
