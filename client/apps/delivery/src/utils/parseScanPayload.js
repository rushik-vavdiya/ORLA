// Pull an order id out of a QR payload (full URL or raw ObjectId)
export const parseScanPayload = raw => {
  const text = String(raw || '').trim()
  if (!text) return null

  const fromPath = text.match(/\/delivery\/scan\/([a-f\d]{24})/i)
  if (fromPath) return fromPath[1]

  const fromSeller = text.match(/\/seller\/orders\/([a-f\d]{24})/i)
  if (fromSeller) return fromSeller[1]

  const fromOrders = text.match(/\/orders\/([a-f\d]{24})/i)
  if (fromOrders) return fromOrders[1]

  if (/^[a-f\d]{24}$/i.test(text)) return text

  return null
}

// The barcode on the label holds 13 digits of the order number. A person may
// also type the full number, such as MH-1765...-9F2C
export const parseOrderNumber = raw => {
  const text = String(raw || '').trim().toUpperCase()
  return /^(MH-\d+-[A-F\d]+|\d{13})$/.test(text) ? text : null
}
