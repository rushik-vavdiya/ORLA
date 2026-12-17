const STORAGE_KEY = 'orla-guest-cart'

const emptyCart = () => ({ items: [], subtotalPaise: 0, totalItems: 0 })

const sameLine = (item, productId, variantId) =>
  String(item.productId) === String(productId) &&
  String(item.variantId || '') === String(variantId || '')

const summarize = items => {
  let subtotalPaise = 0
  let totalItems = 0

  for (const item of items) {
    subtotalPaise += item.lineTotalPaise
    totalItems += item.quantity
  }

  return { items, subtotalPaise, totalItems }
}

const persist = cart => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart.items))
  } catch {
    // Private mode / quota — keep the in-memory cart for this session
  }
  return cart
}

export const readGuestCart = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyCart()

    const items = JSON.parse(raw)
    if (!Array.isArray(items)) return emptyCart()

    return summarize(
      items.filter(
        item =>
          item &&
          item.itemId &&
          item.productId &&
          Number.isFinite(Number(item.pricePaise)) &&
          Number(item.quantity) > 0
      )
    )
  } catch {
    return emptyCart()
  }
}

export const clearGuestCart = () => {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
  return emptyCart()
}

export const addGuestCartItem = ({
  productId,
  variantId = null,
  quantity = 1,
  title,
  slug,
  image,
  name = '',
  pricePaise,
  trackInventory = true,
  stockQuantity = 99
}) => {
  if (!productId || !Number.isFinite(Number(pricePaise))) {
    throw new Error('This product cannot be added to your bag.')
  }

  const nextQuantity = Math.min(99, Math.max(1, Number(quantity) || 1))
  const price = Number(pricePaise)
  const stock = Number(stockQuantity)
  const cart = readGuestCart()
  const existing = cart.items.find(item => sameLine(item, productId, variantId))

  if (existing) {
    const merged = Math.min(99, existing.quantity + nextQuantity)
    if (trackInventory && Number.isFinite(stock) && merged > stock) {
      throw new Error('Insufficient stock')
    }
    existing.quantity = merged
    existing.lineTotalPaise = existing.pricePaise * existing.quantity
    existing.available = !trackInventory || existing.quantity <= stock
    existing.stockQuantity = stock
  } else {
    if (trackInventory && Number.isFinite(stock) && nextQuantity > stock) {
      throw new Error('Insufficient stock')
    }

    cart.items.push({
      itemId: `guest-${productId}-${variantId || 'base'}-${Date.now()}`,
      productId,
      variantId: variantId || null,
      title: title || 'Product',
      slug: slug || '',
      image: image || null,
      name: name || '',
      sku: null,
      pricePaise: price,
      quantity: nextQuantity,
      lineTotalPaise: price * nextQuantity,
      trackInventory: Boolean(trackInventory),
      stockQuantity: Number.isFinite(stock) ? stock : 99,
      available: true
    })
  }

  return persist(summarize(cart.items))
}

export const updateGuestCartItem = (itemId, quantity) => {
  const nextQuantity = Math.min(99, Math.max(1, Number(quantity) || 1))
  const cart = readGuestCart()
  const item = cart.items.find(entry => entry.itemId === itemId)

  if (!item) throw new Error('Cart item not found')

  if (
    item.trackInventory &&
    Number.isFinite(Number(item.stockQuantity)) &&
    nextQuantity > item.stockQuantity
  ) {
    throw new Error('Insufficient stock')
  }

  item.quantity = nextQuantity
  item.lineTotalPaise = item.pricePaise * item.quantity
  item.available =
    !item.trackInventory || item.quantity <= Number(item.stockQuantity)

  return persist(summarize(cart.items))
}

export const removeGuestCartItem = itemId => {
  const cart = readGuestCart()
  const items = cart.items.filter(item => item.itemId !== itemId)
  return persist(summarize(items))
}

/** Payload shape for merging into the signed-in server cart. */
export const getGuestCartMergeItems = () =>
  readGuestCart().items.map(item => ({
    productId: item.productId,
    variantId: item.variantId || undefined,
    quantity: item.quantity
  }))
