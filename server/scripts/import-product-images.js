// Replaces the images and the colour/size variants of products with the ones in
// a Shopify "products export" CSV. Run it from the server folder:
//
//   node scripts/import-product-images.js "path/to/products_export.csv"          preview only
//   node scripts/import-product-images.js "path/to/products_export.csv" --apply  save the changes
//   add --images-only to change photos but keep the colours, sizes, stock and prices
//   node scripts/import-product-images.js --restore "path/to/backup.json"        undo
//
// Only images, variants (colour, size) and the totals that come from the variants
// change. Prices and stock are kept, because the CSV has none.
import 'dotenv/config'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import mongoose from 'mongoose'
import { env } from '../src/config/env.js'
import Product from '../src/modules/product/product.model.js'
import Variant from '../src/modules/variants/variant.model.js'
import { syncProductSummary } from '../src/modules/variants/variant.service.js'

const { EJSON } = mongoose.mongo.BSON

const MAX_IMAGES = 10
const NEW_STOCK = 10 // stock for a size that did not exist before

// Images called "concept-....jpg" have no colour in the name. In this export the
// first 5 of them show the first colour and the rest the second colour.
const CONCEPT_PER_COLOUR = 5
// Checked by eye: these two are the other way round (image position -> colour number)
const COLOUR_FIXES = { 'atlas-diver-automatic-watch': { 14: 1, 16: 0 } }

// ---------- Reading the CSV ----------

// Turns CSV text into a list of rows. Handles "quoted, values" and line breaks.
const parseCsv = text => {
  const rows = []
  let row = []
  let value = ''
  let quoted = false

  for (let i = 0; i < text.length; i++) {
    const char = text[i]

    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        value += '"'
        i++
      } else if (char === '"') {
        quoted = false
      } else {
        value += char
      }
    } else if (char === '"') {
      quoted = true
    } else if (char === ',') {
      row.push(value)
      value = ''
    } else if (char === '\n') {
      row.push(value.replace(/\r$/, ''))
      rows.push(row)
      row = []
      value = ''
    } else {
      value += char
    }
  }

  if (value || row.length) {
    row.push(value)
    rows.push(row)
  }

  const [header, ...lines] = rows
  header[0] = header[0].replace(/^﻿/, '')

  return lines.map(line => Object.fromEntries(header.map((name, i) => [name, line[i] || ''])))
}

// One entry per product: its colour/size list and its images
const readProducts = file => {
  const products = new Map()

  for (const row of parseCsv(readFileSync(file, 'utf8'))) {
    if (!products.has(row.Handle)) {
      products.set(row.Handle, { handle: row.Handle, sku: row['Variant SKU'], options: [], images: [] })
    }

    const product = products.get(row.Handle)

    if (row['Option1 Value']) {
      product.options.push({ colour: row['Option1 Value'], size: row['Option2 Value'].replace(/^'/, '') })
    }

    if (row['Image Src']) {
      product.images.push({
        url: row['Image Src'],
        position: Number(row['Image Position']),
        csvAlt: row['Image Alt Text']
      })
    }
  }

  return [...products.values()]
}

// ---------- Matching images to colours ----------

const slug = text => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const fileName = url => url.split('?')[0].split('/').pop()
const isConcept = image => fileName(image.url).startsWith('concept-')
const isMain = image => /\b(studio|hero)\b/i.test(image.csvAlt)

// Gives every image a colour: from its file name or alt text, or by its place for
// "concept" images that have neither
const addColours = (product, colours) => {
  const images = [...product.images].sort((a, b) => a.position - b.position)
  // Longest first, so "Dark Brown" is found before "Brown"
  const longestFirst = [...colours].sort((a, b) => b.length - a.length)
  let conceptCount = 0

  return images.map(image => {
    const findIn = text => {
      const words = `-${slug(text)}-`
      return longestFirst.find(item => words.includes(`-${slug(item)}-`))
    }

    let colour = findIn(fileName(image.url)) || findIn(image.csvAlt)

    if (isConcept(image)) {
      if (!colour) {
        const fix = COLOUR_FIXES[product.handle]?.[image.position]
        colour = colours[fix ?? (conceptCount < CONCEPT_PER_COLOUR ? 0 : 1)]
      }

      conceptCount++
    }

    if (!colour) throw new Error(`No colour for image ${image.position} of ${product.handle}`)

    return { ...image, colour }
  })
}

const toImage = (title, image, number) => ({
  url: image.url,
  publicId: `shopify/${fileName(image.url).replace(/\.\w+$/, '')}`,
  altText: `${title} ${image.colour} photo ${number}`.slice(0, 150)
})

// ---------- Building the new data ----------

// "Steel/Black" is saved as "Steel & Black", because "/" separates colour and size
const colourName = colour => colour.replaceAll('/', ' & ')
const sizeKey = size => size.replace(/^(US|EU|UK)\s+/i, '').toLowerCase()

const buildVariants = (product, csv, images, oldVariants) => {
  const oldList = oldVariants.map(variant => {
    const [colour, size] = variant.variantName.split('/').map(part => part.trim())
    return { variant, colour, size: size || '' }
  })

  return csv.options.map(({ colour, size }) => {
    const sameColour = oldList.filter(old => old.colour === colourName(colour))
    const same = sameColour.find(old => sizeKey(old.size) === sizeKey(size))
    const price = same?.variant || sameColour[0]?.variant

    let stock = same ? same.variant.stock : NEW_STOCK

    // "One Size" replaces several old sizes: keep their total
    if (!same && size === 'One Size' && sameColour.length) {
      stock = sameColour.reduce((total, old) => total + old.variant.stock, 0)
    }

    return {
      sellerId: product.seller,
      productId: product._id,
      variantName: `${colourName(colour)}/${size}`,
      sku: `${csv.sku || product.slug}-${slug(colour)}-${slug(size)}`.toUpperCase().slice(0, 64),
      price: price?.price ?? product.pricePaise ?? 0,
      comparablePrice: price?.comparablePrice ?? product.compareAtPricePaise ?? 0,
      stock,
      // This colour's photos: named ones first, and the studio or hero shot leads
      images: images
        .filter(image => image.colour === colour)
        .sort((a, b) => isConcept(a) - isConcept(b) || isMain(b) - isMain(a) || a.position - b.position)
        .slice(0, MAX_IMAGES)
        .map((image, i) => toImage(product.title, image, i + 1))
    }
  })
}

// Keeps every variant as it is and only gives it the new photos of its colour
const newPhotos = (product, images, oldVariants) =>
  oldVariants.map(variant => {
    const name = variant.variantName.split('/')[0].trim().toLowerCase()

    return {
      ...variant,
      images: images
        .filter(image => colourName(image.colour).toLowerCase() === name)
        .sort((a, b) => a.position - b.position)
        .slice(0, MAX_IMAGES)
        .map((image, i) => toImage(product.title, image, i + 1))
    }
  })

// The product gallery: the named photos, or all of them when none are named.
// Shop cards show the first photo and, on hover, the last one, so both have to
// be the first colour: its photos, then the other colours, then its last photo.
const buildGallery = (title, images) => {
  const named = images.filter(image => !isConcept(image))
  // Studio and hero shots lead (the sort keeps the CSV order for the rest)
  const chosen = (named.length ? named : images).slice(0, MAX_IMAGES).sort((a, b) => isMain(b) - isMain(a))

  const first = chosen.filter(image => image.colour === chosen[0].colour)
  const others = chosen.filter(image => image.colour !== chosen[0].colour)
  const ordered = [...first.slice(0, -1), ...others, ...first.slice(-1)]

  return ordered.map((image, i) => ({ ...toImage(title, image, i + 1), position: i }))
}

// ---------- Saving ----------

// Saves a product and its variants together: both succeed or neither does
const inTransaction = async work => {
  const session = await mongoose.startSession()

  try {
    await session.withTransaction(() => work(session))
  } finally {
    await session.endSession()
  }
}

const makeBackup = (items) => {
  const data = items.map(({ product, oldVariants }) => ({
    product: {
      _id: product._id,
      images: product.images,
      sku: product.sku,
      pricePaise: product.pricePaise,
      compareAtPricePaise: product.compareAtPricePaise,
      stockQuantity: product.stockQuantity,
      trackInventory: product.trackInventory
    },
    variants: oldVariants
  }))

  mkdirSync('scripts/backups', { recursive: true })
  const file = `scripts/backups/products-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
  writeFileSync(file, EJSON.stringify(data, { relaxed: false }))

  return file
}

const restore = async file => {
  const data = EJSON.parse(readFileSync(file, 'utf8'), { relaxed: false })

  for (const { product, variants } of data) {
    await inTransaction(async session => {
      const { _id, ...fields } = product

      await Product.collection.updateOne({ _id }, { $set: fields }, { session })
      await Variant.collection.deleteMany({ productId: _id }, { session })

      if (variants.length) {
        await Variant.collection.insertMany(variants, { session })
      }
    })
  }

  console.log(`Restored ${data.length} products from ${file}`)
}

// ---------- Run ----------

const args = process.argv.slice(2)
const imagesOnly = args.includes('--images-only')
const option = name => args.find(arg => arg.startsWith(`--${name}=`))?.split('=')[1]
const file = args.find(arg => !arg.startsWith('--'))

if (!file) {
  console.log('Give the CSV file (or --restore and a backup file)')
  process.exit(1)
}

// --db=name uses another database, for testing
await mongoose.connect(env.MONGODB_URI, { dbName: option('db'), autoIndex: false })

try {
  if (args.includes('--restore')) {
    await restore(file)
  } else {
    const items = []
    const missing = []
    const incomplete = [] // a colour has no photo: left as it is

    // Work everything out first, so a problem stops the script before any change
    for (const csv of readProducts(file)) {
      const product = await Product.findOne({ slug: csv.handle }).lean()

      if (!product) {
        missing.push(csv.handle)
        continue
      }

      const colours = [...new Set(csv.options.map(item => item.colour))]
      const images = addColours(csv, colours)
      const oldVariants = await Variant.find({ productId: product._id }).lean()
      const variants = imagesOnly
        ? newPhotos(product, images, oldVariants)
        : buildVariants(product, csv, images, oldVariants)
      const gallery = buildGallery(product.title, images)

      if (variants.some(variant => !variant.images.length)) {
        incomplete.push(csv.handle)
        continue
      }

      items.push({ product, oldVariants, variants, gallery, colours })
    }

    for (const { product, oldVariants, variants, colours } of items) {
      const counts = colours
        .map(colour => `${colour} ${variants.find(v => v.variantName.toLowerCase().startsWith(`${colourName(colour).toLowerCase()}/`))?.images.length ?? 0} img`)
        .join(', ')
      console.log(`${product.slug}: variants ${oldVariants.length} -> ${variants.length} (${counts})`)
    }

    const total = items.reduce((sum, item) => sum + item.variants.length, 0)
    console.log(`\n${items.length} products, ${total} new variants, not found: ${missing.length ? missing.join(', ') : 'none'}`)

    console.log(`Skipped, a colour has no photo: ${incomplete.join(', ') || 'none'}`)

    if (!args.includes('--apply')) {
      console.log('Preview only. Add --apply to save.')
    } else {
      console.log(`Backup saved: ${makeBackup(items)}`)

      for (const { product, variants, gallery } of items) {
        await inTransaction(async session => {
          if (imagesOnly) {
            for (const { _id, images } of variants) {
              await Variant.updateOne({ _id }, { $set: { images } }, { session, runValidators: true })
            }
          } else {
            await Variant.deleteMany({ productId: product._id }, { session })
            await Variant.create(variants, { session, ordered: true })
          }

          const saved = await Product.findById(product._id).session(session)
          saved.images = gallery
          await saved.save({ session, validateModifiedOnly: true })

          await syncProductSummary(product._id, session)
        })
      }

      console.log(`Saved ${items.length} products.`)
    }
  }
} finally {
  await mongoose.disconnect()
}
