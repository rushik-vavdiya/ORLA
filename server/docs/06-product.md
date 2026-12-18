# 06 — Product module

## 1. Aa module shu kaam kare che?

Seller products create/update/status/image manage kare.
Public catalogue: filters, featured, best-sellers, offers, sellers list, slug page.
Prices **paise** ma store thay (₹1 = 100 paise).
Variants/stock sync variants module thi aave — base `pricePaise` / `stockQuantity` pan product par che.

## 2. Real life example

Approved seller "Blue Jeans" product banave — title, slug, categories, pricePaise.
Status pehla `draft`, pachi `active` kare.
Customer `/products/all?category=men/jeans` thi browse kare.
Homepage `/products/featured` ane `/products/best-sellers` jove.

## 3. Files list

| File | Job |
|------|-----|
| `product.routes.js` | Public cached GETs + seller CRUD |
| `product.controller.js` | Thin handlers |
| `product.service.js` | Create/list/filter/featured (large aggregations) |
| `product-image.service.js` | Cloudinary product images (max 10) |
| `product.model.js` | Product schema |
| `product.validation.js` | Zod |

## 4. Full process step by step

### Seller create
1. `requireApprovedSeller` → `req.seller`.
2. Categories active check.
3. Product create with seller id.
4. Images alag route thi upload.

### Public list (`/all`)
1. Query: page, categories, category path/slug/name, search, seller, price, inStock, sortBy.
2. Rating sort special path; biji field sort simple.
3. Response products + pagination (shape stable).

### Featured / best-sellers
1. Aggregation: seller groups, offers, newest per seller, order/review ranking.
2. Cached via `cacheResponse`.

**Note:** `product.service.js` ni aggregations risky — readability mate comments; pipeline math same.

## 5. Flow diagram

```text
Public GET /products/all → cache → getAllProducts → MongoDB
Seller POST /products → auth + approved seller → createProduct
Seller POST /:id/images → multer → Cloudinary → product.images[]
```

## 6. API list

| Method | URL | Kon | Shu | Body/Query | Response |
|--------|-----|-----|-----|------------|----------|
| GET | `/api/v1/products/all` | Public | Catalogue | filters/sort/page | products + pagination |
| GET | `/api/v1/products/sellers` | Public | Sellers with products | — | sellers |
| GET | `/api/v1/products/featured-sellers` | Public | Featured groups | — | groups |
| GET | `/api/v1/products/offers` | Public | Offers | — | offers |
| GET | `/api/v1/products/best-sellers` | Public | Best sellers | — | products |
| GET | `/api/v1/products/featured` | Public | Featured | — | products |
| GET | `/api/v1/products/public/:slug` | Public | Product page | slug | product |
| POST | `/api/v1/products` | Approved seller | Create | title, slug, description, categories, pricePaise... | product |
| GET | `/api/v1/products` | Approved seller | Own list | page, search, stock | list |
| GET | `/api/v1/products/:productId` | Owner seller | One | — | product |
| PATCH | `/api/v1/products/:productId` | Owner | Update | partial | product |
| PATCH | `/api/v1/products/:productId/status` | Owner | draft/active/archived | `{ status }` | product |
| POST | `/api/v1/products/:productId/images` | Owner | Add image | multipart `image`, altText? | images array |

## 7. Code explanation

```javascript
router.use(authenticate, requireApprovedSeller)
```

- Public routes upar define; aa line pachi badha seller-only.

```javascript
pricePaise: z.number().int().min(0)
```

- Money integers — float paisa galat na thay.

## 8. Database model (main fields)

| Field | Meaning |
|-------|---------|
| `seller` | Owner Seller id |
| `title` / `slug` / `description` | Content |
| `categories` | Category ids (min 1) |
| `images[]` | url, publicId, altText, position |
| `sku` / `pricePaise` / `compareAtPricePaise` | Pricing |
| `stockQuantity` / `trackInventory` | Stock (variants sync) |
| `status` | draft / active / archived |
| `publishedAt` | When activated |

## 9. Important rules / edge cases

- Seller only own products edit kari shake.
- Max **10** images.
- LOW_STOCK threshold service ma **5**.
- Public routes pehla; `/:productId` seller section ma — `/all` conflict avoid.
- Catalogue writes cache clear (`clearCacheOnWrite`).

## 10. Common errors

| Message | Kem | Fix |
|---------|-----|-----|
| `One or more categories are invalid or inactive` | Bad category ids | Active categories |
| `Product not found` | Galat id / not owner | Own product id |
| `Maximum 10 images allowed` | Limit | Delete old images first |
| `Minimum price cannot exceed maximum price` | Query | Fix min/max |
| Seller middleware 403 | Not approved | Admin approve |

## 11. Yaad rakhva jevi vaato

- Price = paise integers.
- Public vs seller routes order important.
- Featured aggregations = comment-only simplify.
- Variants stock product summary update kare (07 doc).
- Response messages frontend mate stable.
