// Fills the database with demo data:
//   - 60 customers created on random dates, ~60% with an online profile photo
//   - product reviews on every active product (so cards show a star average)
//   - store reviews on every approved seller
//   - website reviews
//   - a few seller applications (pending / rejected)
//   - orders from the demo customers, in every status, on random dates
//
//   npm run seed:demo            add the data (does nothing if it is already there)
//   npm run seed:demo -- --reset remove the demo data, then add it again
//   npm run seed:demo -- --clean remove the demo data only
//
// Everything this script creates is tied to customers whose email ends in
// @seed.orla.test, so cleaning removes only demo data. Real data is never touched.
// Every demo account signs in with the password printed at the end.

import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { env } from '../src/config/env.js'
import User from '../src/modules/user/user.model.js'
import Seller from '../src/modules/seller/seller.model.js'
import Product from '../src/modules/product/product.model.js'
import ProductReview from '../src/modules/product-reviews/product-review.model.js'
import SellerReview from '../src/modules/seller-reviews/seller-review.model.js'
import WebsiteReview from '../src/modules/review/review.model.js'
import Order from '../src/modules/order/order.model.js'

const SEED_DOMAIN = 'seed.orla.test'
const SEED_PASSWORD = 'Orla@12345'
const USER_COUNT = 60
const DAY = 24 * 60 * 60 * 1000

// ---------- Repeatable randomness ----------

let state = 20261215
const random = () => {
  state = (state + 0x6d2b79f5) | 0
  let t = Math.imul(state ^ (state >>> 15), 1 | state)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const int = (min, max) => Math.floor(random() * (max - min + 1)) + min
const pick = list => list[int(0, list.length - 1)]
const chance = probability => random() < probability
const shuffle = list => {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = int(0, i)
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}
const sample = (list, count) => shuffle(list).slice(0, Math.min(count, list.length))
const normal = () => (random() + random() + random() + random() - 2) / 0.58
const dateBetween = (from, to) => new Date(from + random() * Math.max(0, to - from))
const halfStar = value => Math.min(5, Math.max(0.5, Math.round(value * 2) / 2))

// ---------- Text ----------

const WOMEN = ['Aanya', 'Diya', 'Isha', 'Meera', 'Priya', 'Riya', 'Saanvi', 'Anika', 'Kavya', 'Nisha', 'Tara', 'Ishita', 'Naina', 'Pooja', 'Sneha', 'Aditi', 'Zoya', 'Mira', 'Leena', 'Tanvi', 'Ritika', 'Sara', 'Emma', 'Olivia', 'Sophie', 'Hannah', 'Chloe', 'Maya', 'Amelia', 'Grace']
const MEN = ['Aarav', 'Vihaan', 'Arjun', 'Kabir', 'Rohan', 'Aditya', 'Ishaan', 'Reyansh', 'Karan', 'Dev', 'Neil', 'Yash', 'Rahul', 'Vivek', 'Nikhil', 'Harsh', 'Sameer', 'Dhruv', 'Ayaan', 'Veer', 'Omar', 'Liam', 'Noah', 'Ethan', 'Lucas', 'Daniel', 'Samuel', 'Jack', 'Ryan', 'Leo']
const LAST = ['Sharma', 'Patel', 'Mehta', 'Shah', 'Gupta', 'Iyer', 'Nair', 'Reddy', 'Kapoor', 'Singh', 'Desai', 'Joshi', 'Bose', 'Malhotra', 'Verma', 'Khan', 'Rao', 'Menon', 'Chopra', 'Bhatt', 'Smith', 'Brown', 'Taylor', 'Walker', 'Evans', 'Clarke', 'Hughes', 'Foster', 'Reed', 'Morgan']

const CITIES = [
  ['Mumbai', 'Maharashtra', '400001'], ['Delhi', 'Delhi', '110001'], ['Bengaluru', 'Karnataka', '560001'],
  ['Pune', 'Maharashtra', '411001'], ['Ahmedabad', 'Gujarat', '380001'], ['Surat', 'Gujarat', '395003'],
  ['Jaipur', 'Rajasthan', '302001'], ['Kolkata', 'West Bengal', '700001'], ['Chennai', 'Tamil Nadu', '600001'],
  ['Hyderabad', 'Telangana', '500001']
]

const PRODUCT_TEXT = {
  high: {
    headlines: ['Absolutely love it', 'Worth every rupee', 'Exactly what I wanted', 'Beautiful quality', 'Perfect fit', 'Instant favourite', 'Better than the photos', 'Highly recommend'],
    comments: [
      'The fabric feels premium and the stitching is neat. It fits true to size and I have already worn it several times.',
      'Arrived quickly and looks even better in person. The colour matches the pictures and it washes well.',
      'Really comfortable and easy to style. I got compliments the very first day I wore it.',
      'Great quality for the price. Soft, well finished and the cut is flattering.',
      'I ordered my usual size and it fits perfectly. Packaging was neat and delivery was on time.',
      'Lovely piece. It feels sturdy, looks stylish and goes with almost everything in my wardrobe.'
    ]
  },
  mid: {
    headlines: ['Good, with small flaws', 'Decent for the price', 'Nice but not perfect', 'Does the job', 'Pretty good overall'],
    comments: [
      'Good quality overall. The colour is slightly different from the photos but I still like it.',
      'Comfortable and looks nice. It runs a little small so consider sizing up.',
      'The fabric is fine, though I expected it to be a bit thicker. Happy with the purchase.',
      'Nice design and decent finish. Delivery took a day longer than promised.'
    ]
  },
  low: {
    headlines: ['Not what I expected', 'Disappointed', 'Quality could be better', 'Sizing is off'],
    comments: [
      'The fit was not right for me and the fabric felt thinner than it looks online.',
      'Colour faded after the first wash. Expected better for this price.',
      'It looks fine but the stitching came loose near the seam after a few wears.'
    ]
  }
}

const SELLER_TEXT = {
  high: {
    headlines: ['Great store', 'Reliable seller', 'Smooth experience', 'Fast and careful', 'Will order again'],
    comments: [
      'Quick dispatch, careful packaging and the products matched the listing exactly.',
      'The seller answered my questions fast and delivery was right on time. Very happy.',
      'Consistently good quality across everything I have bought from this store.',
      'Lovely curated collection and a very professional seller. Easy return process too.'
    ]
  },
  mid: {
    headlines: ['Good, could be faster', 'Okay experience', 'Fine overall'],
    comments: [
      'Products are good but my order took longer to ship than I expected.',
      'Decent store. Communication was slow but the order arrived in good condition.'
    ]
  },
  low: {
    headlines: ['Slow to respond', 'Mixed experience'],
    comments: [
      'My order arrived late and support took several days to reply.',
      'The item was fine but the packaging was damaged and the seller was hard to reach.'
    ]
  }
}

const WEBSITE_TEXT = {
  high: [
    'ORLA makes it so easy to discover independent labels in one place. Checkout was smooth and everything arrived beautifully packed.',
    'Love the curation. The site is clean, fast and the product photos are honest. My go-to for new pieces now.',
    'Great mix of small brands, simple returns and quick delivery. Highly recommended.',
    'Shopping here feels premium without the stress. Support replied within an hour when I had a sizing question.',
    'One cart for many brands is a brilliant idea. The whole experience from search to delivery was effortless.',
    'Beautiful design, easy filters and genuinely good products. I keep coming back.'
  ],
  mid: [
    'Nice selection and a clean site. A few more size options would make it perfect.',
    'Good experience overall. Delivery took slightly longer than estimated but the quality was good.'
  ],
  low: ['Liked the products but my order was delayed and tracking updates were slow.']
}

const tier = rating => (rating >= 4 ? 'high' : rating >= 3 ? 'mid' : 'low')

const STORE_PARTS = [
  ['Indigo', 'Loom', 'Thread', 'Weave', 'Saffron', 'Ember', 'Juniper', 'Marigold', 'Willow', 'Cedar'],
  ['House', 'Studio', 'Collective', 'Atelier', 'Co.', 'Works', 'Label', 'Goods']
]
const STORE_BIOS = [
  'Small-batch clothing made with natural fabrics and honest pricing.',
  'Everyday essentials with a considered, minimal feel.',
  'Handcrafted pieces inspired by local textiles and modern cuts.',
  'A family-run label focused on comfort, fit and long-lasting quality.',
  'Contemporary wardrobe staples designed in India.'
]

// ---------- Data builders ----------

const buildUsers = passwordHash => {
  const now = Date.now()
  const used = new Set()
  const users = []

  while (users.length < USER_COUNT) {
    const isWoman = chance(0.5)
    const first = pick(isWoman ? WOMEN : MEN)
    const last = pick(LAST)
    const name = `${first} ${last}`
    if (used.has(name)) continue
    used.add(name)

    const createdAt = dateBetween(now - 540 * DAY, now - 2 * DAY)
    const email = `${first}.${last}${users.length + 1}@${SEED_DOMAIN}`.toLowerCase()

    // Roughly 6 in 10 customers have a photo (a portrait found online)
    const hasPhoto = chance(0.6)
    const portrait = `https://randomuser.me/api/portraits/${isWoman ? 'women' : 'men'}/${int(1, 90)}.jpg`

    users.push({
      name,
      email,
      password: passwordHash,
      role: 'customer',
      status: 'active',
      isEmailVerified: true, // demo accounts can log in without an email code
      profileImage: { url: hasPhoto ? portrait : null, publicId: null },
      createdAt,
      updatedAt: createdAt
    })
  }

  return users.sort((a, b) => a.createdAt - b.createdAt)
}

const buildApplications = customers => {
  // 10 customers apply to sell; most are waiting, a few were turned down
  const applicants = sample(customers, 10)
  const statuses = ['pending', 'pending', 'pending', 'pending', 'pending', 'pending', 'pending', 'rejected', 'rejected', 'pending']
  const slugs = new Set()

  return applicants.map((user, index) => {
    let storeName
    let slug
    do {
      storeName = `${pick(STORE_PARTS[0])} ${pick(STORE_PARTS[1])}`
      slug = `${storeName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${int(10, 99)}`
    } while (slugs.has(slug))
    slugs.add(slug)

    const [city, state, postalCode] = pick(CITIES)
    const appliedAt = dateBetween(Math.max(user.createdAt.getTime(), Date.now() - 45 * DAY), Date.now() - DAY)

    return {
      user: user._id,
      storeName,
      storeSlug: slug,
      sellerType: pick(['individual', 'boutique', 'brand']),
      description: pick(STORE_BIOS),
      storeAddress: { addressLine1: `${int(1, 120)} ${pick(['MG Road', 'Park Street', 'Station Road', 'Lake View', 'Market Lane'])}`, city, state, postalCode, country: 'India' },
      approvalStatus: statuses[index],
      createdAt: appliedAt,
      updatedAt: appliedAt
    }
  })
}

const buildProductReviews = (products, customers) => {
  const now = Date.now()
  const reviews = []

  for (const product of products) {
    // Each product has its own "true" quality so the averages differ
    const quality = 3.3 + random() * 1.6
    const count = int(3, Math.min(14, customers.length))

    for (const user of sample(customers, count)) {
      const rating = halfStar(quality + normal() * 0.7)
      const text = PRODUCT_TEXT[tier(rating)]
      const from = Math.max(user.createdAt.getTime(), new Date(product.createdAt || 0).getTime())
      const createdAt = dateBetween(from, now - DAY / 2)

      reviews.push({
        userId: user._id,
        productId: product._id,
        rating,
        headline: pick(text.headlines),
        comment: pick(text.comments),
        media: [],
        createdAt,
        updatedAt: createdAt
      })
    }
  }

  return reviews
}

const buildSellerReviews = (sellers, customers) => {
  const now = Date.now()
  const reviews = []

  for (const seller of sellers) {
    const quality = 3.5 + random() * 1.4
    const count = int(5, Math.min(22, customers.length))

    for (const user of sample(customers, count)) {
      const rating = halfStar(quality + normal() * 0.6)
      const text = SELLER_TEXT[tier(rating)]
      const createdAt = dateBetween(Math.max(user.createdAt.getTime(), new Date(seller.createdAt || 0).getTime()), now - DAY / 2)

      reviews.push({
        sellerId: seller._id,
        userId: user._id,
        rating,
        headline: pick(text.headlines),
        comment: pick(text.comments),
        createdAt,
        updatedAt: createdAt
      })
    }
  }

  return reviews
}

const buildWebsiteReviews = customers => {
  const now = Date.now()

  return sample(customers, 40).map(user => {
    // Mostly happy; whole stars only
    const rating = Math.min(5, Math.max(1, Math.round(4.3 + normal() * 0.8)))
    const createdAt = dateBetween(user.createdAt.getTime(), now - DAY / 2)

    return {
      userId: user._id,
      rating,
      message: pick(WEBSITE_TEXT[tier(rating)]),
      media: [],
      isHidden: false,
      createdAt,
      updatedAt: createdAt
    }
  })
}

const SHIPPING_FEE_PAISE = 6000 // ₹60
const ESTIMATED_DELIVERY_DAYS = 7

const getEstimatedDeliveryAt = fromDate => {
  const date = new Date(fromDate)
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() + ESTIMATED_DELIVERY_DAYS)
  return date
}
const STREETS = ['MG Road', 'Park Street', 'Station Road', 'Lake View', 'Market Lane', 'Garden Avenue', 'Temple Road']

// Order status mix: mostly delivered, some in progress, a few cancelled or returned
const STATUS_WEIGHTS = [
  ['delivered', 42], ['shipped', 8], ['out_for_delivery', 6], ['processing', 12],
  ['confirmed', 8], ['pending', 10], ['cancelled', 9], ['returned', 5]
]
const pickStatus = () => {
  let roll = random() * STATUS_WEIGHTS.reduce((sum, [, weight]) => sum + weight, 0)
  for (const [status, weight] of STATUS_WEIGHTS) {
    roll -= weight
    if (roll <= 0) return status
  }
  return 'delivered'
}

const paymentFor = status => {
  if (status === 'delivered') return 'paid'
  if (status === 'returned') return 'refunded'
  if (status === 'cancelled') return pick(['pending', 'pending', 'refunded', 'failed'])
  if (status === 'shipped' || status === 'out_for_delivery') return chance(0.7) ? 'paid' : 'pending'
  return chance(0.4) ? 'paid' : 'pending'
}

const buildOrders = (customers, products) => {
  const now = Date.now()
  const orders = []
  let counter = 0

  // Each customer orders 0-5 times, so some have never bought anything
  for (const user of customers) {
    const count = chance(0.2) ? 0 : int(1, 5)

    for (let n = 0; n < count; n++) {
      const items = sample(products, int(1, 3)).map(product => {
        const quantity = chance(0.8) ? 1 : int(2, 3)
        return {
          product: product._id,
          seller: product.seller,
          variantId: null,
          productName: product.title,
          sku: product.sku || `SKU-${String(product._id).slice(-6).toUpperCase()}`,
          pricePaise: product.pricePaise,
          quantity,
          lineTotalPaise: product.pricePaise * quantity,
          sellerStatus: 'pending',
          trackInventory: product.trackInventory !== false
        }
      })

      const status = pickStatus()
      const subtotalPaise = items.reduce((sum, item) => sum + item.lineTotalPaise, 0)
      const createdAt = dateBetween(Math.max(user.createdAt.getTime(), now - 365 * DAY), now - 3 * 60 * 60 * 1000)
      const [city, state, postalCode] = pick(CITIES)
      const stage = ['confirmed', 'processing'].includes(status) ? status : status === 'pending' ? 'pending' : 'processing'

      for (const item of items) item.sellerStatus = stage === 'pending' ? 'pending' : stage

      orders.push({
        orderNumber: `MH-${createdAt.getTime()}-DEMO${String(++counter).padStart(6, '0')}`,
        user: user._id,
        items,
        shippingAddress: {
          fullName: user.name,
          phone: `${pick(['98', '97', '99', '88', '70'])}${int(10000000, 99999999)}`,
          addressLine1: `${int(1, 220)} ${pick(STREETS)}`,
          addressLine2: chance(0.3) ? `Flat ${int(1, 40)}` : '',
          city,
          state,
          postalCode,
          country: 'India'
        },
        subtotalPaise,
        shippingFeePaise: SHIPPING_FEE_PAISE,
        estimatedDeliveryAt: getEstimatedDeliveryAt(createdAt),
        totalPaise: subtotalPaise + SHIPPING_FEE_PAISE,
        orderStatus: status,
        paymentStatus: paymentFor(status),
        createdAt,
        updatedAt: createdAt
      })
    }
  }

  return orders
}

const seedOrders = async customers => {
  const products = await Product.find({ status: 'active', pricePaise: { $gt: 0 } })
    .select('title sku seller pricePaise trackInventory')
    .lean()

  return Order.insertMany(buildOrders(customers, products.filter(product => product.seller)))
}

// ---------- Cleaning ----------

const clean = async () => {
  const seedUsers = await User.find({ email: new RegExp(`@${SEED_DOMAIN.replace(/\./g, '\\.')}$`) }).select('_id').lean()
  const ids = seedUsers.map(user => user._id)

  if (!ids.length) return { users: 0 }

  const [productReviews, sellerReviews, websiteReviews, applications, orders] = await Promise.all([
    ProductReview.deleteMany({ userId: { $in: ids } }),
    SellerReview.deleteMany({ userId: { $in: ids } }),
    WebsiteReview.deleteMany({ userId: { $in: ids } }),
    Seller.deleteMany({ user: { $in: ids } }),
    Order.deleteMany({ user: { $in: ids } })
  ])
  const users = await User.deleteMany({ _id: { $in: ids } })

  return {
    users: users.deletedCount,
    productReviews: productReviews.deletedCount,
    sellerReviews: sellerReviews.deletedCount,
    websiteReviews: websiteReviews.deletedCount,
    applications: applications.deletedCount,
    orders: orders.deletedCount
  }
}

// ---------- Run ----------

const main = async () => {
  const args = process.argv.slice(2)
  const onlyClean = args.includes('--clean')
  const reset = args.includes('--reset')

  await mongoose.connect(env.MONGODB_URI)
  console.log(`Connected to database "${mongoose.connection.name}"`)

  if (onlyClean || reset) {
    console.log('Removed demo data:', await clean())
    if (onlyClean) return
  }

  const existing = await User.countDocuments({ email: new RegExp(`@${SEED_DOMAIN.replace(/\./g, '\\.')}$`) })
  if (existing) {
    // The customers are there; add the orders if an earlier run had none
    const demoCustomers = await User.find({ email: new RegExp(`@${SEED_DOMAIN.replace(/\./g, '\\.')}$`) })
      .select('name createdAt')
      .lean()

    if (await Order.exists({ user: { $in: demoCustomers.map(user => user._id) } })) {
      console.log(`Demo data is already there (${existing} demo customers). Use --reset to rebuild it.`)
      return
    }

    const orders = await seedOrders(demoCustomers)
    console.log(`Added ${orders.length} demo orders for the ${existing} demo customers.`)
    return
  }

  const [products, sellers] = await Promise.all([
    Product.find({ status: 'active' }).select('_id createdAt').lean(),
    Seller.find({ approvalStatus: 'approved' }).select('_id createdAt').lean()
  ])

  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 12)
  const customers = await User.insertMany(buildUsers(passwordHash))

  const [productReviews, sellerReviews, websiteReviews, applications, orders] = await Promise.all([
    ProductReview.insertMany(buildProductReviews(products, customers)),
    SellerReview.insertMany(buildSellerReviews(sellers, customers)),
    WebsiteReview.insertMany(buildWebsiteReviews(customers)),
    Seller.insertMany(buildApplications(customers)),
    seedOrders(customers)
  ])

  const withPhoto = customers.filter(user => user.profileImage?.url).length

  console.log('\nDemo data added:')
  console.log(`  customers            ${customers.length} (${withPhoto} with a profile photo)`)
  console.log(`  product reviews      ${productReviews.length} across ${products.length} products`)
  console.log(`  store reviews        ${sellerReviews.length} across ${sellers.length} stores`)
  console.log(`  website reviews      ${websiteReviews.length}`)
  console.log(`  orders               ${orders.length}`)
  console.log(`  seller applications  ${applications.length} (${applications.filter(a => a.approvalStatus === 'pending').length} pending)`)
  console.log(`\nSign in as any demo customer, e.g. ${customers[0].email}`)
  console.log(`Password for all demo accounts: ${SEED_PASSWORD}`)
}

main()
  .catch(error => {
    console.error('Seeding failed:', error)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
