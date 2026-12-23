// Creates an admin account. The password is read from the environment so it is never saved in the repo:
//
//   ADMIN_PASSWORD='...' node scripts/add-admin.js you@example.com "Your Name"
//
// It will not touch an account that already exists with that email.
import 'dotenv/config'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { env } from '../src/config/env.js'

const email = (process.argv[2] || '').trim().toLowerCase()
const name = (process.argv[3] || 'Admin').trim()
const password = process.env.ADMIN_PASSWORD || ''

if (!email || password.length < 8) {
  console.error('Usage: ADMIN_PASSWORD=<8+ chars> node scripts/add-admin.js <email> "<name>"')
  process.exit(1)
}

await mongoose.connect(env.MONGODB_URI, { autoIndex: false })
try {
  const users = mongoose.connection.db.collection('users')
  const existing = await users.findOne({ email }, { projection: { role: 1, status: 1 } })
  if (existing) {
    console.log(`An account with this email already exists (role: ${existing.role}, status: ${existing.status}). Nothing changed.`)
  } else {
    const now = new Date()
    await users.insertOne({
      name, email, password: await bcrypt.hash(password, 12), role: 'admin', status: 'active',
      isEmailVerified: true, profileImage: { url: null, publicId: null }, createdAt: now, updatedAt: now, __v: 0
    })
    console.log(`Admin created: ${email}`)
  }
} finally {
  await mongoose.disconnect()
}
