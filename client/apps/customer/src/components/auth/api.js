// The Auth starter's auth.api.js calls, on top of ORLA's shared Api client.
// Each function returns the "data" part of the server response.
import {
  registerUser as register,
  resendVerification as resend,
  forgotPassword as forgot,
  resetPassword as reset
} from '@shared/api/auth.api.js'

const data = (request) => request.then((res) => ({ ...res.data.data, message: res.data.message }))

export const registerUser = (formData) => data(register(formData))
export const resendVerification = (email) => data(resend(email))
export const forgotPassword = (email) => data(forgot(email))
export const resetPassword = (body) => data(reset(body))
