# 07 — Variants & inventory

## 1. Aa module shu kaam kare che?

Ek product ni andar alag-alag *variants* (size, color, alag price, alag stock, alag SKU) manage kare che.
Seller panel mathi CRUD + photos.
Storefront par product list ma *cheapest variant* no price ane *badha variants no stock sum* product par `syncProductSummary` thi lakhay che.
Cart ane order stock variant par thi cut thay (order module).

## 2. Real life example

Seller ne "Blue T-Shirt" product che.
Variants: `Blue / S`, `Blue / M`, `Red / M`.
`Blue / S` ma 5 piece, `Blue / M` ma 10, `Red / M` ma 3.
Shop list par product price = sasta variant no price, total stock = 18.
Customer `Blue / M` order kare to te variant ni stock ghate, pachi `syncProductSummary` product par pan update kare.

Blue color mate ek photo upload karo to `POST /color-images` thi `Blue / S` ane `Blue / M` banne ma same photo attach thay.

## 3. Files list

| File | Job |
|------|-----|
| `variant.routes.js` | Seller-only routes, auth + approved seller |
| `variant.controller.js` | Thin handlers → service |
| `variant.service.js` | CRUD, images, `syncProductSummary`, `attachVariants`, `toBuyable` |
| `variant.model.js` | MongoDB schema + indexes |
| `variant.validation.js` | Zod schemas |

Product/order modules `variant.service.js` import kare (stock sync, cart shape).

## 4. Full process step by step

**Create variant**

1. Seller login + approved hoy.
2. `POST /variants` body: productId, variantName, sku, price, comparablePrice, stock (paise, integers).
3. `assertSellerOwnsProduct` — product a seller no j hoy.
4. Same color na siblings par thi shared images copy (nava size mate).
5. Save variant; duplicate SKU per product → 409.
6. `syncProductSummary(productId)` — product card fields update.

**List / get**

1. `GET /variants` — badha seller variants; optional `?productId=` (ownership check).
2. `GET /variants/:variantId` — ek variant + product title/slug populate.

**Update / delete**

1. PATCH partial fields; save; `syncProductSummary`.
2. DELETE variant; Cloudinary images delete only jyare koi variant use na kare; `syncProductSummary`.

**Single-variant image**

1. `POST /:variantId/images` — multipart `image`, max 10 per variant.
2. `DELETE /:variantId/images/:imageId`.

**Color-wide images**

1. `colorOf(variantName)` — `"Red / L"` → `"red"`; size-only name → color `""`.
2. `POST /color-images` — body productId + color; ek upload, badha matching variants ma push.
3. `DELETE /color-images` — query productId, color, publicId; badha variants mathi pull.

## 5. Flow diagram

```text
Seller POST /variants
  → assertSellerOwnsProduct
  → sharedImages (same color)
  → Variant.save
  → syncProductSummary → Product.updateOne (cheapest price + total stock)

Order place (order module)
  → reduce variant stock (session)
  → syncProductSummary(productId, session)

Public product list (product module)
  → attachVariants(products) → har product par variants[]

Color image upload
  → findColorVariants
  → uploadToCloudinary once
  → har variant.images.push (same publicId)
```

## 6. API list

Base: `/api/v1/variants` — **approved seller** jwt required (same as product seller APIs).

| Method | URL | Shu | Body / query | Success message (data) |
|--------|-----|-----|--------------|-------------------------|
| POST | `/` | Create variant | JSON: productId, variantName, sku, price, comparablePrice, stock | 201 Variant created — variant doc |
| GET | `/` | List | query: productId? | 200 Variants fetched — array |
| GET | `/:variantId` | One | — | 200 Variant fetched — variant |
| PATCH | `/:variantId` | Update | partial JSON | 200 Variant updated — variant |
| DELETE | `/:variantId` | Delete | — | 200 Variant deleted — variant |
| POST | `/color-images` | Color photo | multipart: image + JSON body productId, color (default "") | 201 Color image uploaded — `[{ id, images }]` |
| DELETE | `/color-images` | Remove color photo | query: productId, color, publicId | 200 Color image deleted — `[{ id, images }]` |
| POST | `/:variantId/images` | One variant photo | multipart `image` | 201 Variant image uploaded — images array |
| DELETE | `/:variantId/images/:imageId` | Remove one photo | — | 200 Variant image deleted — images array |

## 7. Code explanation

**Variant name → color**

```javascript
export const colorOf = name => {
  const parts = String(name || '').split('/')
  return parts.length > 1 ? parts[0].trim().toLowerCase() : ''
}
```

- `"Chalk / 10"` → color `chalk`; `"10"` (size only) → color empty string.
- Color images ae group mate use thay.

**syncProductSummary (product card sync — logic change nathi)**

1. Badha variants load.
2. Zero variants → return (product summary touch nathi).
3. Loop: sasto `price` walo variant = card price + SKU + comparablePrice.
4. `totalStock` = badha `stock` no sum.
5. `Product.updateOne` → `pricePaise`, `compareAtPricePaise`, `stockQuantity`, `sku`, `trackInventory: true`.

**Ownership**

```javascript
Product.findOne({ _id: productId, seller: sellerId })
```

- Product na male to `404 Product not found` (bija seller no product expose nathi).

**toBuyable**

- Cart/order mate ek object: name, sku, pricePaise, stockQuantity, etc.

## 8. Database model

**Variant**

| Field | Meaning |
|-------|---------|
| `sellerId` | Owner seller |
| `productId` | Parent product |
| `variantName` | Display; color/size pattern upar |
| `sku` | Unique per product (index) |
| `price` | Paise, integer |
| `comparablePrice` | MRP-style; 0 = no strike price |
| `stock` | Integer ≥ 0 |
| `images[]` | `{ url, publicId }`, max 10 |
| `createdAt` / `updatedAt` | timestamps |

Indexes: `{ sellerId, createdAt }`, unique `{ productId, sku }`.

**Product (summary fields — variant module update kare)**

| Field | Source |
|-------|--------|
| `pricePaise` | Cheapest variant `price` |
| `compareAtPricePaise` | Cheapest variant `comparablePrice` or null |
| `stockQuantity` | Sum of variant `stock` |
| `sku` | Cheapest variant `sku` |
| `trackInventory` | `true` when synced from variants |

## 9. Important rules / edge cases

- Prices ane stock **integers** (paise); validation `z.number().int().min(0)`.
- Product par direct stock update block thay jyare variants hoy (product service).
- SKU duplicate same product par → `409`.
- Max 10 images per variant (schema + service).
- Cloudinary: color-level same `publicId` share; delete only jyare `Variant.exists({ 'images.publicId' })` false.
- `color-images` routes `/:variantId` pahela register — "color-images" variant id samji na jay.
- `GET /variants?productId=` — product seller no na hoy to 404 Product not found.
- Variant missing / wrong seller → `404 Variant not found`.
- Size-only variants (`variantName` without `/`) — color `""`; color image APIs pan ae group sathe kaam kare.

## 10. Common errors

| Message / status | Kem | Fix |
|------------------|-----|-----|
| `Invalid ID` | Bad Mongo id | 24 hex chars |
| `Product not found` 404 | Wrong productId or not your product | Own product id |
| `Variant not found` 404 | Wrong id or other seller | Correct variantId |
| `This product already has a variant with this SKU` 409 | Duplicate sku | Unique sku per product |
| `Maximum 10 variant images allowed` 400 | Too many images | Delete first |
| `A variant of this color already has 10 images...` 400 | Color upload | Delete on one size |
| `No variants found for this color` 404 | color mismatch | Check colorOf rules |
| `Variant image not found` 404 | Bad imageId | Subdoc id |
| `At least one field is required` | Empty PATCH body | Send one field |
| Zod strict extra keys | Unknown JSON field | Only documented fields |

## 11. Yaad rakhva jevi vaato

- Variant = real stock unit; product row = **summary** for listing.
- `syncProductSummary` create/update/delete/order pachhi call thay; session orders mate.
- `attachVariants` product listings mate — ek query, Map thi group.
- `CARD_VARIANT_FIELDS` — lightweight fields for cards.
- Color photos = same file on badha sizes of that color.
- `comparablePrice` 0 → product `compareAtPricePaise` null.
- Cheapest variant price winning — expensive variant add karo to card price ghati shake.