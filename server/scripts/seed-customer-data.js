// Gives the customers made by add-customers.js (emails ending @customer.orla.test):
//   - an online profile photo
//   - 1-3 saved addresses
//   - 1-5 orders each, in different statuses, on different dates
//   - product reviews, reviews of the 5 stores and website reviews, with different
//     ratings, texts and dates
// Only these customers are used. Nothing else is changed or removed.
//
//   node scripts/seed-customer-data.js            add the data (stops if it is already there)
//   node scripts/seed-customer-data.js --reset    remove this data first, then add it again
import 'dotenv/config'
import mongoose from 'mongoose'
import { env } from '../src/config/env.js'
import User from '../src/modules/user/user.model.js'
import Seller from '../src/modules/seller/seller.model.js'
import Product from '../src/modules/product/product.model.js'
import Address from '../src/modules/address/address.model.js'
import ProductReview from '../src/modules/product-reviews/product-review.model.js'
import SellerReview from '../src/modules/seller-reviews/seller-review.model.js'
import WebsiteReview from '../src/modules/review/review.model.js'
import Order from '../src/modules/order/order.model.js'

const EMAIL_DOMAIN = 'customer.orla.test'
const DAY = 24 * 60 * 60 * 1000
const SHIPPING_FEE_PAISE = 6000 // ₹60
const ESTIMATED_DELIVERY_DAYS = 7
const FEMALE_NAMES = ['Diya', 'Meera', 'Anaya', 'Isha', 'Saanvi', 'Kiara', 'Myra', 'Navya', 'Riya', 'Tara']

// ---------- Small helpers ----------

const randomNumber = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min
const pickOne = list => list[randomNumber(0, list.length - 1)]
const chance = probability => Math.random() < probability
const shuffle = list => [...list].sort(() => Math.random() - 0.5)
const pickMany = (list, count) => shuffle(list).slice(0, Math.min(count, list.length))
const dateBetween = (from, to) => new Date(from + Math.random() * Math.max(0, to - from))
const roundToHalf = value => Math.min(5, Math.max(0.5, Math.round(value * 2) / 2))
// Rating that clusters around `average` but is sometimes lower or higher
const ratingAround = average => roundToHalf(average + (Math.random() + Math.random() + Math.random() - 1.5) * 1.4)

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


const STREETS = ['MG Road', 'Park Street', 'Station Road', 'Lake View', 'Market Lane', 'Garden Avenue', 'Temple Road']

// ---------- Profile photos ----------

const addProfilePhotos = async customers => {
  const usedNumbers = { women: new Set(), men: new Set() }

  for (const customer of customers) {
    const group = FEMALE_NAMES.includes(customer.name.split(' ')[0]) ? 'women' : 'men'
    let number = randomNumber(1, 90)
    while (usedNumbers[group].has(number) && usedNumbers[group].size < 90) number = randomNumber(1, 90)
    usedNumbers[group].add(number)

    const url = `https://randomuser.me/api/portraits/${group}/${number}.jpg`
    await User.updateOne({ _id: customer._id }, { $set: { profileImage: { url, publicId: null } } })
  }
}

// ---------- Addresses ----------

const buildAddresses = customers => {
  const addresses = []

  for (const customer of customers) {
    const labels = pickMany(['home', 'work', 'other'], randomNumber(1, 3))

    labels.forEach((label, index) => {
      const [city, state, postalCode] = pickOne(CITIES)
      const createdAt = dateBetween(customer.createdAt.getTime(), Date.now() - DAY)

      addresses.push({
        userId: customer._id,
        label: index === 0 ? 'home' : label === 'home' ? 'other' : label,
        fullName: customer.name,
        phone: `${pickOne(['98', '97', '99', '88', '70'])}${randomNumber(10000000, 99999999)}`,
        addressLine1: `${randomNumber(1, 220)} ${pickOne(STREETS)}`,
        addressLine2: chance(0.3) ? `Flat ${randomNumber(1, 40)}` : '',
        city,
        state,
        postalCode,
        country: 'India',
        isDefault: index === 0,
        createdAt,
        updatedAt: createdAt
      })
    })
  }

  return addresses
}

// ---------- Orders ----------

const getEstimatedDeliveryAt = fromDate => {
  const date = new Date(fromDate)
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() + ESTIMATED_DELIVERY_DAYS)
  return date
}

// Newer orders are still in progress, older ones are finished
const pickOrderStatus = ageInDays => {
  if (ageInDays < 1) return pickOne(['pending', 'pending', 'confirmed'])
  if (ageInDays < 3) return pickOne(['confirmed', 'processing', 'processing', 'cancelled'])
  if (ageInDays < 7) return pickOne(['processing', 'shipped', 'out_for_delivery', 'delivered', 'delivered', 'cancelled'])
  const roll = Math.random()
  if (roll < 0.78) return 'delivered'
  if (roll < 0.9) return 'cancelled'
  return 'returned'
}

const getPaymentStatus = orderStatus => {
  if (orderStatus === 'delivered') return 'paid'
  if (orderStatus === 'returned') return 'refunded'
  if (orderStatus === 'cancelled') return pickOne(['pending', 'refunded', 'failed'])
  if (['shipped', 'out_for_delivery'].includes(orderStatus)) return chance(0.7) ? 'paid' : 'pending'
  return chance(0.4) ? 'paid' : 'pending'
}

// Item status has no "returned", a returned order's items were delivered first
const getItemStatus = orderStatus => (orderStatus === 'returned' ? 'delivered' : orderStatus)

const buildOrders = (customers, addressesByUser, products) => {
  const orders = []
  let counter = 0

  for (const customer of customers) {
    const orderCount = chance(0.1) ? 0 : randomNumber(1, 5)

    for (let n = 0; n < orderCount; n++) {
      const createdAt = dateBetween(Math.max(customer.createdAt.getTime(), Date.now() - 180 * DAY), Date.now() - 3 * 60 * 60 * 1000)
      const ageInDays = (Date.now() - createdAt.getTime()) / DAY
      const orderStatus = pickOrderStatus(ageInDays)

      const items = pickMany(products, randomNumber(1, 3)).map(product => {
        const quantity = chance(0.8) ? 1 : randomNumber(2, 3)
        return {
          product: product._id,
          seller: product.seller,
          variantId: null,
          productName: product.title,
          sku: product.sku || `SKU-${String(product._id).slice(-6).toUpperCase()}`,
          pricePaise: product.pricePaise,
          quantity,
          lineTotalPaise: product.pricePaise * quantity,
          sellerStatus: getItemStatus(orderStatus),
          trackInventory: product.trackInventory !== false
        }
      })

      const subtotalPaise = items.reduce((sum, item) => sum + item.lineTotalPaise, 0)
      const address = pickOne(addressesByUser.get(String(customer._id)))
      const finishedAt = orderStatus === 'pending' ? createdAt : new Date(Math.min(Date.now(), createdAt.getTime() + randomNumber(1, 6) * DAY))

      orders.push({
        orderNumber: `MH-${createdAt.getTime()}-${String(++counter).padStart(6, '0')}`,
        user: customer._id,
        items,
        shippingAddress: {
          fullName: address.fullName,
          phone: address.phone,
          addressLine1: address.addressLine1,
          addressLine2: address.addressLine2,
          city: address.city,
          state: address.state,
          postalCode: address.postalCode,
          country: address.country
        },
        subtotalPaise,
        shippingFeePaise: SHIPPING_FEE_PAISE,
        estimatedDeliveryAt: getEstimatedDeliveryAt(createdAt),
        totalPaise: subtotalPaise + SHIPPING_FEE_PAISE,
        orderStatus,
        paymentStatus: getPaymentStatus(orderStatus),
        createdAt,
        updatedAt: finishedAt
      })
    }
  }

  return orders
}

// ---------- Reviews ----------

const buildProductReviews = (products, customers) => {
  const reviews = []

  for (const product of products) {
    // Every product has its own quality, so the star averages differ
    const averageRating = 3 + Math.random() * 2
    const reviewers = pickMany(customers, randomNumber(2, 10))

    for (const customer of reviewers) {
      const rating = ratingAround(averageRating)
      const text = PRODUCT_TEXT[tier(rating)]
      const from = Math.max(customer.createdAt.getTime(), new Date(product.createdAt || 0).getTime())
      const createdAt = dateBetween(from, Date.now() - DAY / 2)

      reviews.push({
        userId: customer._id,
        productId: product._id,
        rating,
        headline: pickOne(text.headlines),
        comment: pickOne(text.comments),
        media: [],
        createdAt,
        updatedAt: createdAt
      })
    }
  }

  return reviews
}

const buildSellerReviews = (sellers, customers) => {
  const reviews = []

  for (const seller of sellers) {
    const averageRating = 3.2 + Math.random() * 1.8

    for (const customer of pickMany(customers, randomNumber(12, 30))) {
      const rating = ratingAround(averageRating)
      const text = SELLER_TEXT[tier(rating)]
      const from = Math.max(customer.createdAt.getTime(), new Date(seller.createdAt || 0).getTime())
      const createdAt = dateBetween(from, Date.now() - DAY / 2)

      reviews.push({
        sellerId: seller._id,
        userId: customer._id,
        rating,
        headline: pickOne(text.headlines),
        comment: pickOne(text.comments),
        createdAt,
        updatedAt: createdAt
      })
    }
  }

  return reviews
}

const buildWebsiteReviews = customers =>
  pickMany(customers, 40).map(customer => {
    // Whole stars from 1 to 5, mostly 4 and 5
    const rating = pickOne([5, 5, 5, 5, 4, 4, 4, 3, 3, 2, 1])
    const createdAt = dateBetween(customer.createdAt.getTime(), Date.now() - DAY / 2)

    return {
      userId: customer._id,
      rating,
      message: pickOne(WEBSITE_TEXT[tier(rating)]),
      media: [],
      isHidden: false,
      createdAt,
      updatedAt: createdAt
    }
  })

// ---------- Reset ----------

const removeCustomerData = async customerIds => {
  await Promise.all([
    Address.deleteMany({ userId: { $in: customerIds } }),
    Order.deleteMany({ user: { $in: customerIds } }),
    ProductReview.deleteMany({ userId: { $in: customerIds } }),
    SellerReview.deleteMany({ userId: { $in: customerIds } }),
    WebsiteReview.deleteMany({ userId: { $in: customerIds } })
  ])
}

// ---------- Run ----------

await mongoose.connect(env.MONGODB_URI)

try {
  const customers = await User.find({
    role: 'customer',
    email: new RegExp(`@${EMAIL_DOMAIN.replace(/\./g, '\\.')}$`)
  }).lean()

  if (!customers.length) {
    console.log(`No customers found. Run "node scripts/add-customers.js" first.`)
    process.exit(1)
  }

  const customerIds = customers.map(customer => customer._id)

  if (process.argv.includes('--reset')) {
    await removeCustomerData(customerIds)
    console.log('Removed the earlier data of these customers')
  } else if (await Order.exists({ user: { $in: customerIds } })) {
    console.log('These customers already have data. Use --reset to rebuild it.')
    process.exit(0)
  }

  const [products, sellers] = await Promise.all([
    Product.find({ status: 'active', pricePaise: { $gt: 0 }, seller: { $ne: null } })
      .select('title sku seller pricePaise trackInventory createdAt')
      .lean(),
    Seller.find({ approvalStatus: 'approved' }).select('_id createdAt').lean()
  ])

  await addProfilePhotos(customers)

  const addresses = await Address.insertMany(buildAddresses(customers))
  const addressesByUser = new Map()
  for (const address of addresses) {
    const key = String(address.userId)
    addressesByUser.set(key, [...(addressesByUser.get(key) || []), address])
  }

  const orders = await Order.insertMany(buildOrders(customers, addressesByUser, products))
  const productReviews = await ProductReview.insertMany(buildProductReviews(products, customers), { ordered: false })
  const sellerReviews = await SellerReview.insertMany(buildSellerReviews(sellers, customers), { ordered: false })
  const websiteReviews = await WebsiteReview.insertMany(buildWebsiteReviews(customers))

  console.log('\nAdded for these customers:')
  console.log(`  profile photos   ${customers.length}`)
  console.log(`  addresses        ${addresses.length}`)
  console.log(`  orders           ${orders.length}`)
  console.log(`  product reviews  ${productReviews.length} (${products.length} products)`)
  console.log(`  store reviews    ${sellerReviews.length} (${sellers.length} stores)`)
  console.log(`  website reviews  ${websiteReviews.length}`)
} finally {
  await mongoose.disconnect()
}
