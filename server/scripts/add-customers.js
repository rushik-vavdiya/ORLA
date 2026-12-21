// Adds demo customers with different sign-up dates. Only customers are added,
// nothing else is changed. Run it from the server folder:
//
//   node scripts/add-customers.js          adds 50 customers
//   node scripts/add-customers.js 20       adds 20 customers
//
// Every customer signs in with the same password (PASSWORD below).
import 'dotenv/config'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { env } from '../src/config/env.js'

const PASSWORD = 'Customer@12345'
const EMAIL_DOMAIN = 'customer.orla.test'
const SPREAD_DAYS = 180 // sign-up dates are spread over the last 180 days

const FIRST_NAMES = ['Aarav', 'Diya', 'Rohan', 'Meera', 'Kabir', 'Anaya', 'Vihaan', 'Isha', 'Arjun', 'Saanvi',
  'Reyansh', 'Kiara', 'Ishaan', 'Myra', 'Aditya', 'Navya', 'Krish', 'Riya', 'Dev', 'Tara']
const LAST_NAMES = ['Sharma', 'Patel', 'Mehta', 'Iyer', 'Reddy', 'Nair', 'Gupta', 'Joshi', 'Kapoor', 'Desai',
  'Bose', 'Shah', 'Verma', 'Rao', 'Malhotra']

const count = Number(process.argv[2]) || 50
const DAY = 24 * 60 * 60 * 1000

const randomBetween = (min, max) => min + Math.floor(Math.random() * (max - min + 1))

await mongoose.connect(env.MONGODB_URI, { autoIndex: false })

try {
  const users = mongoose.connection.db.collection('users')
  const passwordHash = await bcrypt.hash(PASSWORD, 12)
  const customers = []
  let number = 1

  while (customers.length < count) {
    const first = FIRST_NAMES[randomBetween(0, FIRST_NAMES.length - 1)]
    const last = LAST_NAMES[randomBetween(0, LAST_NAMES.length - 1)]
    const email = `${first}.${last}${number}@${EMAIL_DOMAIN}`.toLowerCase()
    number++

    if (await users.findOne({ email })) continue

    // A different sign-up date and time for every customer
    const createdAt = new Date(Date.now() - randomBetween(0, SPREAD_DAYS * DAY))

    customers.push({
      name: `${first} ${last}`,
      email,
      password: passwordHash,
      role: 'customer',
      status: 'active',
      isEmailVerified: true, // demo accounts can log in without an email code
      profileImage: { url: null, publicId: null },
      createdAt,
      updatedAt: createdAt,
      __v: 0
    })
  }

  await users.insertMany(customers)

  console.log(`Added ${customers.length} customers`)
  console.log(`Example sign-in: ${customers[0].email}`)
  console.log(`Password for all: ${PASSWORD}`)
} finally {
  await mongoose.disconnect()
}
