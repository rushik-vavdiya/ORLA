import { Api } from './client.js'

export const getCrmConnection = () => Api.get('/crm')
export const connectCrm = ({ apiKey, baseUrl }) => Api.put('/crm', { apiKey, baseUrl })
export const testCrmConnection = () => Api.post('/crm/test')
export const disconnectCrm = () => Api.delete('/crm')
