// Adds followers to the approved stores, using the customers made by
// add-customers.js (emails ending @customer.orla.test). It also removes
// followers whose user no longer exists.
//
//   node scripts/seed-seller-followers.js          adds followers (people who already follow stay)
//   node scripts/seed-seller-followers.js --reset  removes these customers as followers first
import 'dotenv/config'
import mongoose from 'mongoose'
import { env } from '../src/config/env.js'
import User from '../src/modules/user/user.model.js'
import Seller from '../src/modules/seller/seller.model.js'

const EMAIL_DOMAIN = 'customer.orla.test'

const randomNumber = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min
const pickMany = (list, count) => [...list].sort(() => Math.random() - 0.5).slice(0, Math.min(count, list.length))

await mongoose.connect(env.MONGODB_URI)

try {
  const sellers = await Seller.collection
  const existingIds = (await User.find().select('_id').lean()).map(user => user._id)

  // Followers whose account is gone
  const removed = await sellers.updateMany({}, { $pull: { followers: { $nin: existingIds } } })
  console.log(`Stores cleaned of followers without a user: ${removed.modifiedCount}`)

  const customers = await User.find({
    role: 'customer',
    status: 'active',
    email: new RegExp(`@${EMAIL_DOMAIN.replace(/\./g, '\\.')}$`)
  }).select('_id').lean()
  const customerIds = customers.map(customer => customer._id)

  if (process.argv.includes('--reset')) {
    await sellers.updateMany({}, { $pull: { followers: { $in: customerIds } } })
    console.log('Removed these customers from every store')
  }

  const approvedSellers = await Seller.find({ approvalStatus: 'approved' }).select('storeName').lean()

  for (const seller of approvedSellers) {
    // Each store has its own popularity: 12 to 40 of the 50 customers
    const followers = pickMany(customerIds, randomNumber(12, 40))
    await sellers.updateOne({ _id: seller._id }, { $addToSet: { followers: { $each: followers } } })

    const total = (await sellers.findOne({ _id: seller._id })).followers.length
    console.log(`${seller.storeName}: ${total} followers`)
  }
} finally {
  await mongoose.disconnect()
}
