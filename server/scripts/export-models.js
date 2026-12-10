// Exports every document of every Mongoose model into its own JSON file.
// Usage (from server/): node scripts/export-models.js
// Output: ORLA/model-data/<ModelName>.json
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import mongoose from 'mongoose'
import { env } from '../src/config/env.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const srcDir = path.resolve(__dirname, '../src')
const outDir = path.resolve(__dirname, '../../model-data')

async function findModelFiles(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) files.push(...(await findModelFiles(full)))
    else if (entry.name.endsWith('.model.js')) files.push(full)
  }
  return files
}

async function main() {
  // Register every model with mongoose
  for (const file of await findModelFiles(srcDir)) {
    await import(pathToFileURL(file).href)
  }

  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 })
  await fs.mkdir(outDir, { recursive: true })

  const summary = []
  for (const [name, Model] of Object.entries(mongoose.models)) {
    // Read raw collection so every stored field is included (even select:false ones)
    const docs = await Model.collection.find({}).toArray()
    const file = path.join(outDir, `${name}.json`)
    await fs.writeFile(file, JSON.stringify(docs, null, 2), 'utf8')
    summary.push({ model: name, collection: Model.collection.collectionName, count: docs.length })
  }

  console.table(summary)
  console.log(`Exported to ${outDir}`)
  await mongoose.disconnect()
}

main().catch(async (err) => {
  console.error(err)
  await mongoose.disconnect().catch(() => {})
  process.exit(1)
})
