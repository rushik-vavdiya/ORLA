// Adds newsletter sign-ups and contact messages from the customers made by
// add-customers.js (emails ending @customer.orla.test). Nothing else is changed.
//
//   node scripts/seed-newsletter-contact.js          add them (customers already added are skipped)
//   node scripts/seed-newsletter-contact.js --reset  remove these customers' sign-ups and messages first
import 'dotenv/config'
import mongoose from 'mongoose'
import { env } from '../src/config/env.js'
import User from '../src/modules/user/user.model.js'
import Newsletter from '../src/modules/newsletter/newsletter.model.js'
import Contact from '../src/modules/contact/contact.model.js'

const EMAIL_DOMAIN = 'customer.orla.test'
const DAY = 24 * 60 * 60 * 1000

const randomNumber = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min
const pickOne = list => list[randomNumber(0, list.length - 1)]
const chance = probability => Math.random() < probability
const pickMany = (list, count) => [...list].sort(() => Math.random() - 0.5).slice(0, Math.min(count, list.length))
const dateBetween = (from, to) => new Date(from + Math.random() * Math.max(0, to - from))

// Messages, grouped by the "about" choice on the contact form
const MESSAGES = {
  'An order': [
    'Hi, I placed an order a few days ago and the tracking has not changed. Could you check where it is?',
    'My order arrived but one item is missing from the parcel. Please tell me how to get it sorted.',
    'I would like to change the delivery address of my latest order. Is it still possible?',
    'The size I received does not fit. How do I start an exchange?',
    'Can you confirm whether my payment went through? I was charged but the order still says pending.'
  ],
  'Shopping on ORLA': [
    'Do you restock sold-out sizes? I have been waiting for my size in a jacket I love.',
    'Is cash on delivery available in my city? I could not find it at checkout.',
    'Can I combine items from different sellers into one delivery to save on shipping?',
    'How long does a refund usually take after a return is picked up?'
  ],
  'Selling on ORLA': [
    'I run a small label and would like to sell on ORLA. What do I need to apply?',
    'Is there a fee to list products, and how often do sellers get paid?',
    'I applied to become a seller last week. How long does approval normally take?'
  ],
  'Something else': [
    'Just wanted to say the site is beautiful and easy to use. Keep it up!',
    'The product page was slow to load on my phone yesterday. Thought you should know.',
    'Do you have a gift card option? I would like to send one to a friend.',
    'Could you add more size guides to the product pages? It would really help.'
  ]
}
const ABOUT_CHOICES = ['An order', 'An order', 'Shopping on ORLA', 'Shopping on ORLA', 'Selling on ORLA', 'Something else']

await mongoose.connect(env.MONGODB_URI)

try {
  const customers = await User.find({
    role: 'customer',
    email: new RegExp(`@${EMAIL_DOMAIN.replace(/\./g, '\\.')}$`)
  }).lean()
  const emails = customers.map(customer => customer.email)
  const ids = customers.map(customer => customer._id)

  if (process.argv.includes('--reset')) {
    await Newsletter.deleteMany({ email: { $in: emails } })
    await Contact.deleteMany({ userId: { $in: ids } })
    console.log('Removed the earlier sign-ups and messages of these customers')
  }

  const alreadySubscribed = new Set((await Newsletter.find({ email: { $in: emails } }).select('email').lean()).map(item => item.email))
  const alreadyWrote = new Set((await Contact.find({ userId: { $in: ids } }).select('userId').lean()).map(item => String(item.userId)))

  const subscribers = []
  const messages = []

  for (const customer of customers) {
    const joined = customer.createdAt.getTime()

    // About 70% of customers subscribe, some on the day they joined
    if (!alreadySubscribed.has(customer.email) && chance(0.7)) {
      const createdAt = dateBetween(joined, Math.min(Date.now() - DAY / 2, joined + 30 * DAY))
      subscribers.push({ email: customer.email, createdAt, updatedAt: createdAt })
    }

    // About half of them wrote to support, 1 or 2 times
    if (!alreadyWrote.has(String(customer._id)) && chance(0.5)) {
      for (let n = 0; n < randomNumber(1, 2); n++) {
        const about = pickOne(ABOUT_CHOICES)
        const createdAt = dateBetween(joined, Date.now() - 2 * 60 * 60 * 1000)
        // Older messages were mostly answered, newer ones are still waiting
        const ageInDays = (Date.now() - createdAt.getTime()) / DAY
        const repliedAt = ageInDays > 3 && chance(0.75) ? new Date(createdAt.getTime() + randomNumber(1, 48) * 60 * 60 * 1000) : null

        messages.push({
          userId: customer._id,
          name: customer.name,
          email: customer.email,
          whatsappNumber: chance(0.6) ? `+91${pickOne(['98', '97', '99', '88', '70'])}${randomNumber(10000000, 99999999)}` : undefined,
          about,
          message: pickOne(MESSAGES[about]),
          repliedAt,
          createdAt,
          updatedAt: repliedAt || createdAt
        })
      }
    }
  }

  await Newsletter.insertMany(subscribers, { timestamps: false })
  await Contact.insertMany(messages, { timestamps: false })

  console.log(`Newsletter sign-ups added: ${subscribers.length}`)
  console.log(`Contact messages added: ${messages.length} (${messages.filter(m => m.repliedAt).length} answered, ${messages.filter(m => !m.repliedAt).length} waiting)`)
} finally {
  await mongoose.disconnect()
}
