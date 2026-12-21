// Adds approved delivery partners that cover the cities of your sellers:
//   - gives every seller without a store address one (a different city each)
//   - creates 6 delivery users (role "delivery") with an approved delivery profile
//   - makes delivery jobs for the existing orders, so the partners have work and history
//
//   node scripts/add-delivery-partners.js
//
// Every partner signs in with the same password (PASSWORD below). Safe to run again.
import 'dotenv/config'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { env } from '../src/config/env.js'
import User from '../src/modules/user/user.model.js'
import Seller from '../src/modules/seller/seller.model.js'
import Order from '../src/modules/order/order.model.js'
import DeliveryPartner from '../src/modules/delivery/delivery.model.js'
import DeliveryAssignment from '../src/modules/delivery/assignment.model.js'
import { openDeliveryJob } from '../src/modules/delivery/assignment.service.js'

const PASSWORD = 'Delivery@12345'
const EMAIL_DOMAIN = 'delivery.orla.test'
const DAY = 24 * 60 * 60 * 1000

// One store city for each seller, in this order
const STORE_CITIES = [
  { city: 'Mumbai', state: 'Maharashtra', postalCode: '400001', stateCode: 'MH', area: 'Fort' },
  { city: 'Bengaluru', state: 'Karnataka', postalCode: '560001', stateCode: 'KA', area: 'MG Road' },
  { city: 'Delhi', state: 'Delhi', postalCode: '110001', stateCode: 'DL', area: 'Connaught Place' },
  { city: 'Ahmedabad', state: 'Gujarat', postalCode: '380001', stateCode: 'GJ', area: 'Ashram Road' },
  { city: 'Jaipur', state: 'Rajasthan', postalCode: '302001', stateCode: 'RJ', area: 'MI Road' }
]

// 6 partners: one for each store city, and a second one in the first city
const PARTNERS = [
  { name: 'Ravi Kumar', cityIndex: 0, vehicleType: 'bike' },
  { name: 'Imran Shaikh', cityIndex: 0, vehicleType: 'scooter' },
  { name: 'Suresh Gowda', cityIndex: 1, vehicleType: 'bike' },
  { name: 'Manoj Yadav', cityIndex: 2, vehicleType: 'scooter' },
  { name: 'Jignesh Parmar', cityIndex: 3, vehicleType: 'van' },
  { name: 'Deepak Meena', cityIndex: 4, vehicleType: 'bike' }
]

const randomNumber = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min

await mongoose.connect(env.MONGODB_URI)

try {
  // 1. Store addresses for the sellers
  const sellers = await Seller.find({ approvalStatus: 'approved' }).sort({ createdAt: 1 })
  const sellerCities = []

  for (const [index, seller] of sellers.entries()) {
    if (!seller.storeAddress?.city) {
      const place = STORE_CITIES[index % STORE_CITIES.length]
      seller.storeAddress = {
        addressLine1: `${randomNumber(1, 90)} ${place.area}`,
        addressLine2: '',
        city: place.city,
        state: place.state,
        postalCode: place.postalCode,
        country: 'India'
      }
      await seller.save({ validateModifiedOnly: true })
    }
    sellerCities.push(seller.storeAddress.city)
    console.log(`Store address: ${seller.storeName} -> ${seller.storeAddress.city}`)
  }

  // 2. Delivery partners (approved)
  const passwordHash = await bcrypt.hash(PASSWORD, 12)
  const partners = []

  for (const [index, entry] of PARTNERS.entries()) {
    const place = STORE_CITIES[entry.cityIndex]
    const email = `delivery${index + 1}.${place.city.toLowerCase()}@${EMAIL_DOMAIN}`
    let user = await User.findOne({ email })

    if (!user) {
      const createdAt = new Date(Date.now() - randomNumber(20, 120) * DAY)
      user = await User.create({ name: entry.name, email, password: passwordHash, role: 'delivery', status: 'active', isEmailVerified: true, createdAt, updatedAt: createdAt })
    }

    let partner = await DeliveryPartner.findOne({ user: user._id })

    if (!partner) {
      partner = await DeliveryPartner.create({
        user: user._id,
        fullName: entry.name,
        phone: `${['98', '97', '99', '88', '70'][index % 5]}${randomNumber(10000000, 99999999)}`,
        vehicleType: entry.vehicleType,
        vehicleNumber: `${place.stateCode}${String(randomNumber(1, 40)).padStart(2, '0')}${String.fromCharCode(65 + randomNumber(0, 25))}${String.fromCharCode(65 + randomNumber(0, 25))}${randomNumber(1000, 9999)}`,
        city: place.city,
        address: {
          addressLine1: `${randomNumber(1, 120)} ${place.area}`,
          addressLine2: '',
          city: place.city,
          state: place.state,
          postalCode: place.postalCode,
          country: 'India'
        },
        notes: 'Demo delivery partner',
        approvalStatus: 'approved',
        reviewedAt: new Date(user.createdAt.getTime() + DAY)
      })
    }

    partners.push(partner)
    console.log(`Partner: ${entry.name} (${place.city}) ${email}`)
  }

  // 3. Delivery jobs for the existing orders
  const orders = await Order.find({
    orderStatus: { $in: ['processing', 'shipped', 'out_for_delivery', 'delivered', 'returned'] }
  })
  let created = 0

  for (const order of orders) {
    if (await DeliveryAssignment.exists({ order: order._id })) continue

    // The job opens at the first seller with a store city; delivered orders were open once too
    const asOpen = order.toObject()
    asOpen.orderStatus = 'processing'
    const job = await openDeliveryJob(asOpen)
    if (!job) continue

    if (order.orderStatus === 'processing') {
      created++
      continue
    }

    // A partner who covers the store city takes the job
    const local = partners.filter(partner => partner.city.toLowerCase() === job.cityNorm)
    const partner = local.length ? local[randomNumber(0, local.length - 1)] : partners[0]
    const acceptedAt = new Date(order.createdAt.getTime() + randomNumber(2, 20) * 60 * 60 * 1000)

    const update = { acceptedBy: partner._id, acceptedAt, status: 'accepted' }
    if (order.orderStatus === 'out_for_delivery') update.status = 'out_for_delivery'
    if (['delivered', 'returned'].includes(order.orderStatus)) {
      update.status = 'delivered'
      update.deliveredAt = order.updatedAt
    }

    await DeliveryAssignment.updateOne({ _id: job._id }, { $set: update })
    created++
  }

  console.log(`\nDelivery jobs made: ${created}`)
  console.log(`Password for all partners: ${PASSWORD}`)
} finally {
  await mongoose.disconnect()
}
