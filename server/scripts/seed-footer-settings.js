// Fills the storefront footer "Visit" and "Follow" columns (location + social links).
// Only these footer fields are changed; the rest of the site settings stay as they are.
// The links are placeholders: replace them in Admin > Site settings.
//
//   node scripts/seed-footer-settings.js
import 'dotenv/config'
import mongoose from 'mongoose'
import { env } from '../src/config/env.js'
import SiteSettings from '../src/modules/site-settings/site-settings.model.js'

const footer = {
  'footer.locationName': 'ORLA Studio',
  'footer.address': '12 Linen Lane, Ring Road\nSurat, Gujarat 395002\nIndia',
  'footer.mapUrl': 'https://www.google.com/maps/search/?api=1&query=Ring+Road+Surat+Gujarat',
  'footer.socials.instagram': 'https://www.instagram.com/',
  'footer.socials.facebook': 'https://www.facebook.com/',
  'footer.socials.youtube': 'https://www.youtube.com/',
  'footer.socials.x': 'https://x.com/',
  'footer.socials.tiktok': 'https://www.tiktok.com/',
  'footer.socials.whatsapp': 'https://wa.me/15555999333'
}

await mongoose.connect(env.MONGODB_URI)
const result = await SiteSettings.findOneAndUpdate(
  { key: 'storefront' },
  { $set: footer, $setOnInsert: { key: 'storefront' } },
  { new: true, upsert: true, setDefaultsOnInsert: true }
)
console.log('Footer updated:', JSON.stringify(result.footer, null, 2))
await mongoose.disconnect()
