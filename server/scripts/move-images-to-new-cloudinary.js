// Copies every image the database points at (old Cloudinary account + Shopify CDN)
// into the Cloudinary account in .env, then points the database at the new copies.
// Run it from the server folder:
//
//   node scripts/move-images-to-new-cloudinary.js            preview: only counts
//   node scripts/move-images-to-new-cloudinary.js --upload   copy the images (database NOT touched)
//   node scripts/move-images-to-new-cloudinary.js --apply    switch the database to the new copies
//   node scripts/move-images-to-new-cloudinary.js --restore "scripts/backups/images-....json"   undo
//
// Safe to run again: images already copied are skipped. --apply only switches an
// image that was copied successfully, everything else keeps its old address.
import 'dotenv/config'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import mongoose from 'mongoose'
import cloudinary from '../src/config/cloudinary.js'
import { env } from '../src/config/env.js'

const MAP_FILE = 'scripts/backups/image-map.json'
const CONCURRENCY = 6
const NEW_BASE = `https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/`

const args = process.argv.slice(2)
const isOldImage = value =>
  typeof value === 'string' &&
  /^https:\/\/(cdn\.shopify\.com|res\.cloudinary\.com|randomuser\.me)\//.test(value) &&
  !value.startsWith(NEW_BASE)

// "https://cdn.shopify.com/.../files/name.png?v=1" -> "shopify/name"
// "https://res.cloudinary.com/old/image/upload/v1/a/b.png" -> "moved/a/b"
const publicIdFor = url => {
  const clean = url.split('?')[0]

  if (clean.includes('randomuser.me')) {
    return `avatars/${clean.split('/api/portraits/')[1].replace(/\.\w+$/, '').replace(/\//g, '-')}`
  }

  if (clean.includes('cdn.shopify.com')) {
    return `shopify/${decodeURIComponent(clean.split('/').pop()).replace(/\.\w+$/, '')}`
  }

  const path = clean.split('/upload/')[1].replace(/^(?:[^/]+,[^/]+\/)*v\d+\//, '')
  return `moved/${decodeURIComponent(path).replace(/\.\w+$/, '')}`
}

// Every place that holds an image address: collection, how to read and write it
const collectUrls = async db => {
  const urls = new Set()
  const walk = value => {
    if (isOldImage(value)) urls.add(value)
    else if (Array.isArray(value)) value.forEach(walk)
    else if (value && typeof value === 'object' && !value._bsontype && !(value instanceof Date)) Object.values(value).forEach(walk)
  }

  for (const { name } of await db.listCollections().toArray()) {
    for await (const doc of db.collection(name).find({})) walk(doc)
  }

  return urls
}

const loadMap = () => (existsSync(MAP_FILE) ? JSON.parse(readFileSync(MAP_FILE, 'utf8')) : {})
const saveMap = map => {
  mkdirSync('scripts/backups', { recursive: true })
  writeFileSync(MAP_FILE, JSON.stringify(map, null, 1))
}

const upload = async urls => {
  const map = loadMap()
  const todo = [...urls].filter(url => !map[url])
  let done = 0
  let failed = 0

  console.log(`${urls.size} images in the database, ${urls.size - todo.length} already copied, ${todo.length} to copy`)

  const worker = async () => {
    while (todo.length) {
      const url = todo.pop()
      const publicId = publicIdFor(url)

      try {
        const result = await cloudinary.uploader.upload(url, {
          public_id: publicId,
          overwrite: false,
          resource_type: 'image'
        })
        map[url] = { url: result.secure_url, publicId: result.public_id }
        done++
      } catch (error) {
        failed++
        console.log(`FAILED ${url}\n   ${error.message || error.error?.message}`)
      }

      if ((done + failed) % 50 === 0) {
        saveMap(map)
        console.log(`  ${done + failed} / ${done + failed + todo.length} ...`)
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker))
  saveMap(map)
  console.log(`Copied ${done}, failed ${failed}. Map saved in ${MAP_FILE}`)
}

// Swaps old addresses for new ones. A sibling "publicId" is swapped together with its "url".
const rewrite = (value, map, stats) => {
  if (typeof value === 'string') {
    const hit = map[value]
    if (!hit) return value
    stats.swapped++
    return hit.url
  }

  if (Array.isArray(value)) return value.map(item => rewrite(item, map, stats))

  if (value && typeof value === 'object' && !value._bsontype && !(value instanceof Date)) {
    const hit = typeof value.url === 'string' && map[value.url]
    const copy = {}

    for (const [key, item] of Object.entries(value)) copy[key] = rewrite(item, map, stats)
    if (hit && 'publicId' in value) copy.publicId = hit.publicId

    return copy
  }

  return value
}

const apply = async db => {
  const map = loadMap()
  if (!Object.keys(map).length) throw new Error('Nothing copied yet. Run with --upload first.')

  const backup = []
  const stats = { swapped: 0, docs: 0 }

  for (const { name } of await db.listCollections().toArray()) {
    const ops = []

    for await (const doc of db.collection(name).find({})) {
      const before = { swapped: stats.swapped }
      const { _id, ...fields } = doc
      const updated = rewrite(fields, map, stats)

      if (stats.swapped === before.swapped) continue

      const changed = Object.keys(updated).filter(key => JSON.stringify(updated[key]) !== JSON.stringify(fields[key]))
      backup.push({ collection: name, _id, fields: Object.fromEntries(changed.map(key => [key, fields[key]])) })
      ops.push({ updateOne: { filter: { _id }, update: { $set: Object.fromEntries(changed.map(key => [key, updated[key]])) } } })
    }

    if (ops.length) {
      stats.docs += ops.length
      mkdirSync('scripts/backups', { recursive: true })
      writeFileSync(
        BACKUP_FILE,
        mongoose.mongo.BSON.EJSON.stringify(backup, { relaxed: false })
      ) // written before each collection is changed
      await db.collection(name).bulkWrite(ops, { ordered: false })
      console.log(`${name}: ${ops.length} documents updated`)
    }
  }

  console.log(`Switched ${stats.swapped} image addresses in ${stats.docs} documents. Backup: ${BACKUP_FILE}`)
}

const restore = async (db, file) => {
  const { EJSON } = mongoose.mongo.BSON
  const backup = EJSON.parse(readFileSync(file, 'utf8'), { relaxed: false })

  for (const { collection, _id, fields } of backup) {
    await db.collection(collection).updateOne({ _id }, { $set: fields })
  }

  console.log(`Restored ${backup.length} documents from ${file}`)
}

const BACKUP_FILE = `scripts/backups/images-${new Date().toISOString().replace(/[:.]/g, '-')}.json`

await mongoose.connect(env.MONGODB_URI, { autoIndex: false })

try {
  const db = mongoose.connection.db

  if (args.includes('--restore')) {
    await restore(db, args.find(arg => !arg.startsWith('--')))
  } else if (args.includes('--apply')) {
    await apply(db)
  } else {
    const urls = await collectUrls(db)

    if (args.includes('--upload')) {
      await upload(urls)
    } else {
      const bySource = { shopify: 0, cloudinary: 0 }
      urls.forEach(url => bySource[url.includes('shopify') ? 'shopify' : 'cloudinary']++)
      console.log(`New account: ${env.CLOUDINARY_CLOUD_NAME}`)
      console.log(`To move: ${urls.size} images (${bySource.shopify} Shopify, ${bySource.cloudinary} old Cloudinary)`)
      console.log('Preview only. Add --upload to copy them, then --apply to switch the database.')
    }
  }
} finally {
  await mongoose.disconnect()
}
