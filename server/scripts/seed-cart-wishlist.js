// Adds carts and wishlists for the customers made by add-customers.js
// (emails ending @customer.orla.test), and removes carts and wishlists whose
// user no longer exists.
//
//   node scripts/seed-cart-wishlist.js          clean up, then add (customers that already have data are skipped)
//   node scripts/seed-cart-wishlist.js --reset  remove these customers' carts and wishlists first, then add again
import 'dotenv/config'
import mongoose from 'mongoose'
import { env } from '../src/config/env.js'
import User from '../src/modules/user/user.model.js'
import Product from '../src/modules/product/product.model.js'
import Variant from '../src/modules/variants/variant.model.js'
import Cart from '../src/modules/cart/cart.model.js'
import Wishlist from '../src/modules/wishlist/wishlist.model.js'

const EMAIL_DOMAIN = 'customer.orla.test'
const DAY = 24 * 60 * 60 * 1000

const randomNumber = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min
const chance = probability => Math.random() < probability
const pickMany = (list, count) => [...list].sort(() => Math.random() - 0.5).slice(0, Math.min(count, list.length))
const dateBetween = (from, to) => new Date(from + Math.random() * Math.max(0, to - from))

// Deletes carts and wishlist items that belong to a user who does not exist
const removeOrphans = async () => {
  const existingIds = (await User.find().select('_id').lean()).map(user => user._id)
  const carts = await Cart.deleteMany({ user: { $nin: existingIds } })
  const wishlist = await Wishlist.deleteMany({ userId: { $nin: existingIds } })
  console.log(`Removed carts without a user: ${carts.deletedCount}, wishlist items without a user: ${wishlist.deletedCount}`)
}

await mongoose.connect(env.MONGODB_URI)

try {
  await removeOrphans()

  const customers = await User.find({
    role: 'customer',
    email: new RegExp(`@${EMAIL_DOMAIN.replace(/\./g, '\\.')}$`)
  }).lean()
  const customerIds = customers.map(customer => customer._id)

  if (process.argv.includes('--reset')) {
    await Cart.deleteMany({ user: { $in: customerIds } })
    await Wishlist.deleteMany({ userId: { $in: customerIds } })
    console.log('Removed the earlier carts and wishlists of these customers')
  }

  const products = await Product.find({ status: 'active' }).select('_id createdAt').lean()
  const variants = await Variant.find({ stock: { $gt: 0 } }).select('productId stock').lean()
  const variantsByProduct = new Map()
  for (const variant of variants) {
    const key = String(variant.productId)
    variantsByProduct.set(key, [...(variantsByProduct.get(key) || []), variant])
  }
  const buyable = products.filter(product => variantsByProduct.has(String(product._id)))

  const haveCart = new Set((await Cart.find({ user: { $in: customerIds } }).select('user').lean()).map(cart => String(cart.user)))
  const haveWishlist = new Set((await Wishlist.find({ userId: { $in: customerIds } }).select('userId').lean()).map(item => String(item.userId)))

  const carts = []
  const wishlistItems = []

  for (const customer of customers) {
    const key = String(customer._id)
    const joined = customer.createdAt.getTime()

    // About 70% of customers have something in their bag: 1-4 different products
    if (!haveCart.has(key) && chance(0.7)) {
      const updatedAt = dateBetween(Math.max(joined, Date.now() - 30 * DAY), Date.now() - 60 * 60 * 1000)
      const items = pickMany(buyable, randomNumber(1, 4)).map(product => {
        const variant = pickMany(variantsByProduct.get(String(product._id)), 1)[0]
        return { product: product._id, variant: variant._id, quantity: Math.min(randomNumber(1, 3), variant.stock) }
      })
      carts.push({ user: customer._id, items, createdAt: dateBetween(Math.max(joined, updatedAt.getTime() - 10 * DAY), updatedAt.getTime()), updatedAt })
    }

    // About 80% have saved products: 2-8 of them, saved on different days
    if (!haveWishlist.has(key) && chance(0.8)) {
      for (const product of pickMany(products, randomNumber(2, 8))) {
        const createdAt = dateBetween(Math.max(joined, new Date(product.createdAt || 0).getTime()), Date.now() - 60 * 60 * 1000)
        wishlistItems.push({ userId: customer._id, productId: product._id, createdAt, updatedAt: createdAt })
      }
    }
  }

  await Cart.insertMany(carts, { timestamps: false })
  await Wishlist.insertMany(wishlistItems, { timestamps: false })

  console.log(`Carts added: ${carts.length} (${carts.reduce((sum, cart) => sum + cart.items.length, 0)} items)`)
  console.log(`Wishlist items added: ${wishlistItems.length} for ${new Set(wishlistItems.map(item => String(item.userId))).size} customers`)
} finally {
  await mongoose.disconnect()
}
