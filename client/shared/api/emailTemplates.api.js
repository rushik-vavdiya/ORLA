import { Api, multipartConfig } from './client.js'

const BASE = '/newsletter/templates'

export const getEmailTemplates = () => Api.get(BASE)

export const getEmailTemplate = id => Api.get(`${BASE}/${id}`)

export const createEmailTemplate = template => Api.post(BASE, template)

export const updateEmailTemplate = (id, template) => Api.put(`${BASE}/${id}`, template)

export const deleteEmailTemplate = id => Api.delete(`${BASE}/${id}`)

export const previewEmail = (template, config) => Api.post(`${BASE}/preview`, template, config)

export const uploadEmailImage = file => {
  const form = new FormData()
  form.append('image', file)
  return Api.post(`${BASE}/images`, form, multipartConfig)
}

export const sendTestEmail = id => Api.post(`${BASE}/${id}/test`)

// Without emails, the template goes to every subscriber
export const sendEmailTemplate = (id, emails) => Api.post(`${BASE}/${id}/send`, { emails })
