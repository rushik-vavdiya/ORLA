// Uploads the website's own pictures (client/shared/assets/images/*.webp) to the
// Cloudinary account in .env and writes their addresses to
// client/shared/assets/cloudImages.js. Run from the server folder:
//   node scripts/upload-site-images.js
import 'dotenv/config'
import { readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import cloudinary from '../src/config/cloudinary.js'

const DIR = path.resolve('../client/shared/assets/images')
const files = readdirSync(DIR).filter(file => file.endsWith('.webp'))
const urls = {}

for (const file of files) {
  const name = file.replace(/\.webp$/, '')
  const result = await cloudinary.uploader.upload(path.join(DIR, file), {
    public_id: `orla/site/${name}`,
    overwrite: true,
    resource_type: 'image'
  })
  urls[name] = result.secure_url
  console.log('OK', name, result.secure_url)
}

const body = Object.entries(urls)
  .map(([name, url]) => `  '${name}': '${url}'`)
  .join(',\n')

writeFileSync(
  path.resolve('../client/shared/assets/cloudImages.js'),
  `// Website pictures hosted on Cloudinary. Made by server/scripts/upload-site-images.js\nexport const siteImages = {\n${body}\n}\n`
)
