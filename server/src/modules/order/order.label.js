// Draws the shipping label: a 6 x 4 inch landscape PDF.
// Every position below is measured on a 1536 x 1024 design and scaled down to the page.
import { existsSync } from 'node:fs'
import PDFDocument from 'pdfkit'
import bwipjs from 'bwip-js'
import { env } from '../../config/env.js'

const PAGE = [432, 288]
const SCALE = PAGE[0] / 1536
const ITEMS_PER_PAGE = 3

// Windows fonts when the machine has them (they include ₹), PDF fonts otherwise
const fontFile = (name, fallback) => {
  const path = `C:/Windows/Fonts/${name}`
  return existsSync(path) ? path : fallback
}
const REGULAR = fontFile('arial.ttf', 'Helvetica')
const BOLD = fontFile('arialbd.ttf', 'Helvetica-Bold')
const SCRIPT = fontFile('segoesc.ttf', 'Times-Italic')
const RUPEE = REGULAR === 'Helvetica' ? 'Rs. ' : '₹'

const money = paise => `${RUPEE}${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`

// pdfkit can only place JPG and PNG, so ask the image host for a small JPG
const loadImage = async url => {
  if (!url) return null

  let source = url
  if (url.includes('cdn.shopify.com')) source = `${url}${url.includes('?') ? '&' : '?'}width=500&format=pjpg`
  if (url.includes('res.cloudinary.com')) source = url.replace('/upload/', '/upload/f_jpg,w_500/')

  try {
    const response = await fetch(source, { signal: AbortSignal.timeout(8000) })
    if (!response.ok) return null

    const file = Buffer.from(await response.arrayBuffer())
    const isJpg = file[0] === 0xff && file[1] === 0xd8
    const isPng = file[0] === 0x89 && file[1] === 0x50
    return isJpg || isPng ? file : null
  } catch {
    return null // the label is still useful without the photo
  }
}

// Writes one line of text centred on height y. Long text gets smaller, never cut.
const write = (doc, text, x, y, { size = 30, font = REGULAR, color = '#111111', width, align = 'left', spacing = 0 } = {}) => {
  doc.font(font).fontSize(size).fillColor(color)
  const measure = () => doc.widthOfString(text, { characterSpacing: spacing })

  if (width && measure() > width) doc.fontSize((size = (size * width) / measure()))

  const left = align === 'center' ? x - measure() / 2 : align === 'right' ? x - measure() : x
  doc.text(text, left, y - size * 0.55, { lineBreak: false, characterSpacing: spacing })
}

const line = (doc, x1, y1, x2, y2) => doc.moveTo(x1, y1).lineTo(x2, y2).lineWidth(2).stroke('#222222')

// A small icon drawn on a 24 x 24 grid, centred on x, y
const icon = (doc, path, x, y, size, { filled = false } = {}) => {
  doc.save().translate(x - size / 2, y - size / 2).scale(size / 24)
  doc.path(path)
  if (filled) doc.fill('#111111')
  else doc.lineWidth(2).lineCap('round').lineJoin('round').stroke('#111111')
  doc.restore()
}

const ICONS = {
  person: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10z M2 22c0-5 4.5-8 10-8s10 3 10 8z',
  pin: 'M12 1C7.5 1 4 4.5 4 9c0 6 8 14 8 14s8-8 8-14c0-4.500-3.500-8-8-8zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6z',
  phone: 'M5 2h4l2 6-3 2c1.500 3 3 4.500 6 6l2-3 6 2v4c0 1.500-1.500 3-3 3C10 21.500 2.500 14 2 5c0-1.500 1.500-3 3-3z',
  shield: 'M12 1l9 3.500v6c0 6-4 10.500-9 12.500-5-2-9-6.500-9-12.500v-6z',
  tick: 'M8 12l3 3 5-6',
  returns: 'M4 9a9 9 0 1 1-1 5 M3 4v5h5',
  headset: 'M4 15v-3a8 8 0 0 1 16 0v3 M4 13h3v6H4z M17 13h3v6h-3z M19 19c0 2-2 3-5 3',
  heart: 'M12 21C4 15 2 11 3 7.500 4.500 3 10 3 12 7.500 14 3 19.500 3 21 7.500c1 3.500-1 7.500-9 13.500z'
}

// The ORLA wordmark, drawn so it looks the same everywhere
const logo = doc => {
  doc.save().lineWidth(9).lineJoin('miter')
  doc.ellipse(133, 86, 34, 35).stroke('#111111')
  doc.path('M200 124V52H232C250 52 257 61 257 72S250 92 232 92H200 M230 92L259 124').stroke()
  doc.path('M297 48V119H343').stroke()
  doc.path('M366 124L398 52L430 124').stroke()
  doc.restore()
  write(doc, 'FASHION FOR EVERY YOU', 100, 146, { size: 18, spacing: 4.5, width: 336 })
}

const header = (doc, order) => {
  doc.roundedRect(22, 16, 1493, 983, 28).lineWidth(2.5).stroke('#222222')
  logo(doc)
  line(doc, 513, 37, 513, 160)
  write(doc, 'Shop Smart.', 565, 82, { size: 32 })
  write(doc, 'Wear Better.', 565, 123, { size: 32 })

  doc.roundedRect(1069, 36, 424, 61, 12).fill('#111111')
  write(doc, `Order #${order.orderNumber}`, 1281, 67, { size: 32, font: BOLD, color: '#ffffff', align: 'center', width: 396 })

  const date = order.createdAt.toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata'
  })
  write(doc, `Order Date: ${date.replace(' at ', ', ').replace(/(am|pm)$/, m => m.toUpperCase())}`, 1281, 122, { size: 23, align: 'center' })
}

const sectionTitle = (doc, title, y) => {
  doc.roundedRect(56, y, 729, 53, 14).fill('#ebebeb')
  write(doc, title, 79, y + 27, { size: 31, font: BOLD })
}

const address = (doc, to) => {
  sectionTitle(doc, 'Shipping Address', 178)
  icon(doc, ICONS.person, 96, 264, 34, { filled: true })
  write(doc, to.fullName, 145, 265, { size: 31, font: BOLD, width: 630 })
  icon(doc, ICONS.pin, 96, 316, 36, { filled: true })
  const street = [to.addressLine1, to.addressLine2, `${to.city} - ${to.postalCode}`].filter(Boolean).join(', ')
  write(doc, street, 145, 314, { width: 630 })
  write(doc, `${to.state}, ${to.country}`, 145, 351, { width: 630 })
  icon(doc, ICONS.phone, 96, 401, 32, { filled: true })
  write(doc, to.phone, 145, 400, { width: 630 })
}

// "Black/M" reads as a colour and a size
const variantText = name => {
  if (!name) return ''
  const parts = name.split('/').map(part => part.trim())
  return parts.length === 2 ? `Color: ${parts[0]}  |  Size: ${parts[1]}` : parts.join('  |  ')
}

const photo = (doc, image, x, y, width, height) => {
  doc.save().roundedRect(x, y, width, height, 14).clip()
  doc.rect(x, y, width, height).fill('#f3ede6')
  if (image) doc.image(image, x, y, { cover: [width, height], align: 'center', valign: 'center' })
  doc.restore()
}

// One product is shown large, as in the design; two or three share the space
const products = (doc, items) => {
  sectionTitle(doc, 'Product Details', 444)

  if (items.length === 1) {
    const [item] = items
    const variant = variantText(item.name)
    photo(doc, item.photo, 76, 506, 216, 232)

    if (variant) {
      write(doc, item.productName, 318, 541, { size: 31, font: BOLD, width: 460 })
      write(doc, variant, 318, 590, { size: 29, width: 460 })
      write(doc, `Qty: ${item.quantity}`, 318, 634, { size: 29 })
      write(doc, money(item.lineTotalPaise), 320, 694, { size: 34, font: BOLD })
      return
    }

    // No color or size: three lines, centred on the photo, with no empty gap
    write(doc, item.productName, 318, 571, { size: 31, font: BOLD, width: 460 })
    write(doc, `Qty: ${item.quantity}`, 318, 620, { size: 29 })
    write(doc, money(item.lineTotalPaise), 320, 678, { size: 34, font: BOLD })
    return
  }

  items.forEach((item, index) => {
    const top = 506 + index * 82
    photo(doc, item.photo, 76, top, 66, 74)
    write(doc, item.productName, 160, top + 21, { size: 26, font: BOLD, width: 440 })
    write(doc, [variantText(item.name), `Qty: ${item.quantity}`].filter(Boolean).join('  |  '), 160, top + 55, { size: 22, width: 440 })
    write(doc, money(item.lineTotalPaise), 771, top + 37, { size: 26, font: BOLD, align: 'right' })
  })
}

const totals = (doc, { subtotal, shipping }) => {
  line(doc, 72, 761, 785, 761)
  write(doc, 'Subtotal', 79, 800)
  write(doc, money(subtotal), 771, 800, { align: 'right' })
  write(doc, 'Shipping Charges', 79, 846)
  write(doc, shipping === null ? 'Per order' : money(shipping), 771, 846, { align: 'right' })
  line(doc, 72, 887, 785, 887)
  write(doc, 'Total Amount', 79, 932, { size: 34, font: BOLD })
  write(doc, money(subtotal + (shipping || 0)), 771, 932, { size: 34, font: BOLD, align: 'right' })
}

const codes = (doc, order, { bars, qr }) => {
  line(doc, 820, 167, 820, 968)
  doc.image(bars, 862, 165, { width: 610, height: 127 })
  write(doc, order.orderNumber, 1167, 318, { size: 31, align: 'center', width: 610 })
  doc.image(qr, 868, 390, { width: 270, height: 270 })
  line(doc, 1180, 362, 1180, 692)

  // ORLA's own delivery team carries every parcel. Centred beside the QR code.
  write(doc, 'Delivery Partner', 1217, 495, { size: 31, font: BOLD })
  write(doc, 'ORLA Partners', 1219, 559, { size: 30, width: 270 })
}

const thankYou = doc => {
  doc.roundedRect(850, 715, 647, 273, 18).fill('#faf1e8')
  write(doc, 'Thank You!', 1150, 795, { size: 62, font: SCRIPT, align: 'center', width: 380 })
  icon(doc, ICONS.heart, 1378, 792, 68)
  write(doc, 'For shopping with ORLA', 917, 874, { size: 26 })
  line(doc, 1240, 860, 1240, 890)
  write(doc, 'Keep shining!', 1273, 874, { size: 26 })

  icon(doc, ICONS.shield, 888, 944, 42, { filled: true })
  doc.save().translate(888 - 21, 944 - 21).scale(42 / 24).path(ICONS.tick).lineWidth(2.4).stroke('#ffffff').restore()
  write(doc, 'Safe & Secure', 917, 934, { size: 20 })
  write(doc, 'Shopping', 917, 956, { size: 20 })
  line(doc, 1072, 922, 1072, 966)
  icon(doc, ICONS.returns, 1124, 944, 38)
  write(doc, 'Easy Returns', 1155, 945, { size: 20 })
  line(doc, 1302, 922, 1302, 966)
  icon(doc, ICONS.headset, 1352, 944, 40)
  write(doc, 'Dedicated', 1383, 934, { size: 20 })
  write(doc, 'Support', 1383, 956, { size: 20 })
}

// items: this store's products, each with an image URL
export const createLabelPdf = async ({ order, items, wholeOrder }) => {
  const [bars, qr, ...photos] = await Promise.all([
    // Line barcode: the delivery partner scans it to update the order. It holds only
    // the number in the middle of "MH-1765...-9F2C", so the bars are wide enough for a camera.
    bwipjs.toBuffer({ bcid: 'code128', text: order.orderNumber.split('-')[1] || order.orderNumber, scale: 4, height: 14, paddingwidth: 8 }),
    // Square barcode: delivery partner scans to check shipped status and deliver
    bwipjs.toBuffer({
      bcid: 'qrcode',
      text: new URL(`/delivery/scan/${order._id}`, env.LABEL_SITE_URL || env.FRONTEND_URL).href,
      scale: 6
    }),
    ...items.map(item => loadImage(item.image))
  ])

  const amounts = {
    subtotal: items.reduce((sum, item) => sum + item.lineTotalPaise, 0),
    // The delivery fee covers the whole order, so a part parcel does not add it
    shipping: wholeOrder ? order.shippingFeePaise : null
  }

  const doc = new PDFDocument({ size: PAGE, margin: 0, autoFirstPage: false })
  const chunks = []
  doc.on('data', chunk => chunks.push(chunk))
  const finished = new Promise(resolve => doc.on('end', () => resolve(Buffer.concat(chunks))))

  // More than three products continue on another label with the same codes
  for (let start = 0; start < items.length; start += ITEMS_PER_PAGE) {
    doc.addPage()
    // The design is taller in its own units than the page, so stop pdfkit adding pages for it
    doc.page.margins.bottom = -2000
    doc.scale(SCALE)

    header(doc, order)
    address(doc, order.shippingAddress)
    products(doc, items.slice(start, start + ITEMS_PER_PAGE).map((item, index) => ({ ...item, photo: photos[start + index] })))
    totals(doc, amounts)
    codes(doc, order, { bars, qr })
    thankYou(doc)
  }

  doc.end()
  return finished
}
