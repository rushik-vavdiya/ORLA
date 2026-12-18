# 12 — Reviews (website, product, seller)

ORLA ma **tri review prakar** che. Badha alag folder ane alag MongoDB collection ma che.

| Prakar | Base URL | Shu review che |
|--------|----------|----------------|
| Website | `/api/v1/reviews` | Customer ORLA platform mate feedback |
| Product | `/api/v1/product-reviews` | Customer ek product mate |
| Seller (store) | `/api/v1/seller-reviews` | Customer ek dukan/seller mate |

## 1. Aa modules shu kaam kare che?

**Website reviews** — homepage/testimonials mate. Rating **1–5 whole stars**. Message required. Photos/video optional (max 4 image + 1 video). **Admin** review hide/show kari shake (`isHidden`).

**Product reviews** — product detail page mate. Rating **0.5 step** (half star). Headline/comment optional. Media optional (same limits). **Seller** aapna products par review hide/show kari shake.

**Seller reviews** — seller store page mate. Rating half-star. **Comment required**. Media **nathi**. Ek user ek store mate **fakta ek** review (duplicate → 409). Store owner aapni dukan review **nathi** kari shaktu (403). **Seller** review hide/show kari shake.

Shared media upload: `server/src/modules/upload/review-media.service.js` (website ane product reviews mate).

## 2. Real life example

**Website:** Priya ORLA app ghani var use kare che. "5 star + short message + 2 photos" mokle. Admin spam review hide kare.

**Product:** Ramesh jeans kharidi. Product page par 4.5 star, headline "Perfect fit", ek photo. Seller bad review hide kare (customer list ma na dikhay).

**Seller:** Meena "Ravi Fashion" store thi order kare. Store page par 5 star ane comment lakhse. Pachhi rating edit kari shake. Bijju customer same store par farithi navu review nathi kari shaktu.

## 3. Files list

### Website — `src/modules/review/`

| File | Job |
|------|-----|
| `review.routes.js` | URLs — `/mine`, `/admin` pehla register (routing order) |
| `review.controller.js` | Request → service → `sendResponse` |
| `review.service.js` | CRUD, admin visibility, Cloudinary media |
| `review.model.js` | `Review` schema |
| `review.validation.js` | Zod |

### Product — `src/modules/product-reviews/`

| File | Job |
|------|-----|
| `product-review.routes.js` | Public, user, seller manage routes |
| `product-review.controller.js` | Thin handlers |
| `product-review.service.js` | CRUD, seller list + search + pagination |
| `product-review.model.js` | `ProductReview` schema + index |
| `product-review.validation.js` | Zod |

### Seller — `src/modules/seller-reviews/`

| File | Job |
|------|-----|
| `seller-review.routes.js` | Store public, manage, user CRUD |
| `seller-review.controller.js` | Thin handlers |
| `seller-review.service.js` | CRUD, aggregate summary, unique per user |
| `seller-review.model.js` | `SellerReview` schema + unique index |
| `seller-review.validation.js` | Zod |

## 4. Full process step by step

### Website review create
1. User login (Bearer token).
2. `POST /api/v1/reviews` multipart: `rating`, `message`, optional `images[]`, `video`.
3. Middleware upload + media limits check.
4. Zod validate body.
5. Service Cloudinary par upload → `Review.create`.
6. Fail thay to uploaded files delete (rollback).

### Product review create
1. Login + `POST /api/v1/product-reviews` with `productId`, `rating`, optional headline/comment/media.
2. Product exists check → 404 `Product not found` jo na hoy.
3. Pachi same media flow as website.

### Seller review create
1. Login + `POST /api/v1/seller-reviews` JSON: `sellerId`, `rating`, `comment`, optional `headline`.
2. Seller **approved** hoy joiye → na hoy to `Approved store not found`.
3. User seller no owner na hoy → 403 `You cannot review your own store`.
4. Duplicate (same user + seller) → 409 `You have already reviewed this store`.

### Hide / show (visibility)
- Website: **admin** only — `PATCH /api/v1/reviews/admin/:reviewId/visibility` body `{ isHidden: true/false }`.
- Product: **seller** — `PATCH /api/v1/product-reviews/seller/manage/:reviewId/visibility` (review aapna product par j hoy to j).
- Seller: **seller** — `PATCH /api/v1/seller-reviews/manage/:reviewId/visibility`.

Public lists ma `isHidden !== true` filter (purana documents ma field missing hoy to pan visible).

## 5. Flow diagram

```mermaid
sequenceDiagram
  participant Client
  participant Routes
  participant Ctrl as Controller
  participant Svc as Service
  participant Cloud as Cloudinary
  participant DB as MongoDB

  Client->>Routes: POST review + media
  Routes->>Ctrl: auth + validate + files
  Ctrl->>Svc: create*Review(...)
  Svc->>Cloud: uploadReviewFiles
  Svc->>DB: create document
  Svc-->>Ctrl: populated review
  Ctrl-->>Client: 201 + success message
```

Seller review (no media):

```text
POST /seller-reviews → validate JSON → createSellerReview → SellerReview.create → 201
```

## 6. API list

### Website — `/api/v1/reviews`

| Method | URL | Kon | Shu kare | Body / notes | Typical success message |
|--------|-----|-----|----------|--------------|-------------------------|
| GET | `/` | Public (cached) | Visible reviews list | — | Reviews fetched successfully |
| GET | `/:reviewId` | Public | One visible review | params | Reviews fetched successfully |
| GET | `/mine` | User | Mari reviews (hidden pan) | Bearer | Reviews fetched successfully |
| POST | `/` | User | Navu review | multipart rating, message, media | Review created successfully |
| PATCH | `/:reviewId` | User | Update own review | multipart + optional removeMedia | Review updated successfully |
| DELETE | `/:reviewId` | User | Delete own + Cloudinary cleanup | — | Review deleted successfully |
| GET | `/admin` | Admin | Badha reviews | Bearer admin | Reviews fetched successfully |
| PATCH | `/admin/:reviewId/visibility` | Admin | Hide/show | `{ isHidden }` | Review hidden / Review shown |

### Product — `/api/v1/product-reviews`

| Method | URL | Kon | Shu kare | Body / notes | Typical success message |
|--------|-----|-----|----------|--------------|-------------------------|
| GET | `/product/:productId` | Public | Product ni visible reviews | — | Product reviews fetched successfully |
| GET | `/:reviewId` | Public | One visible review | — | Product review fetched successfully |
| GET | `/user` | User | Mari product reviews | Bearer | Your product reviews fetched successfully |
| POST | `/` | User | Create | multipart + productId | Product review created successfully |
| PATCH | `/:reviewId` | User | Update own | multipart | Product review updated successfully |
| DELETE | `/:reviewId` | User | Delete own | — | Product review deleted successfully |
| GET | `/seller/manage` | Approved seller | Paginated list + search | query page, limit, search | Product reviews fetched successfully |
| PATCH | `/seller/manage/:reviewId/visibility` | Approved seller | Hide/show | `{ isHidden }` | Product review visibility updated successfully |

### Seller — `/api/v1/seller-reviews`

| Method | URL | Kon | Shu kare | Body / notes | Typical success message |
|--------|-----|-----|----------|--------------|-------------------------|
| GET | `/store/:sellerId` | Public | Reviews + summary | — | Store reviews fetched successfully |
| GET | `/mine/:sellerId` | User | Mari review aa store mate | — | Your store review fetched successfully |
| POST | `/` | User | Create | JSON sellerId, rating, comment | Store review created successfully |
| PATCH | `/:reviewId` | User | Update own | JSON | Store review updated successfully |
| DELETE | `/:reviewId` | User | Delete own | — | Store review deleted successfully |
| GET | `/manage` | Approved seller | Paginated + search | query | Store reviews fetched successfully |
| PATCH | `/manage/:reviewId/visibility` | Seller | Hide/show | `{ isHidden }` | Store review visibility updated successfully |

Public store response shape: `{ reviews: [...], summary: { averageRating, reviewCount } }`.

## 7. Code explanation

### Visible reviews filter (website + product + seller public)

```javascript
const VISIBLE_REVIEWS = { isHidden: mongoose.trusted({ $ne: true }) };
```

Purana documents ma `isHidden` field nathi — te pan public list ma aavse. Fakt `isHidden: true` wala chhupay.

### Product review — seller manage filter

Seller ni product ids `Product.distinct('_id', { seller: sellerId })` thi lidhi. Review filter `productId: { $in: productIds }`. Visibility update aa j scope ma thay — bijja seller nu review update nathi thatu.

### Seller review — duplicate guard

MongoDB unique index `{ sellerId, userId }`. Biji create → error code `11000` → API `409 You have already reviewed this store`.

### Media limits (website + product)

`review-media.service.js`: max **4** photos, **1** video. Overflow → `400` with fixed English messages (frontend par depend kari shakay).

### Update with removeMedia

Client `removeMedia` ma Cloudinary `publicId` list mokle (JSON array ke single). Service media split kare, navi files upload, removed files Cloudinary thi delete.

## 8. Database models

### Review (website)

| Field | Meaning |
|-------|---------|
| `userId` | Kon lakhiyo |
| `rating` | 1–5 integer |
| `message` | Text (required) |
| `media[]` | kind, url, publicId |
| `isHidden` | Admin hide flag |
| `createdAt` / `updatedAt` | timestamps |

### ProductReview

| Field | Meaning |
|-------|---------|
| `userId`, `productId` | Links |
| `rating` | 0.5–5 half steps |
| `headline`, `comment` | Optional text |
| `media[]` | Same shape as website |
| `isHidden` | Seller hide flag |
| Index | `{ productId, isHidden }` |

### SellerReview

| Field | Meaning |
|-------|---------|
| `sellerId`, `userId` | Links |
| `rating` | Half steps |
| `headline` | Optional, default `''` |
| `comment` | Required |
| `isHidden` | Seller hide flag |
| Unique | one review per user per seller |

## 9. Important rules / edge cases

- Route order: `review.routes` ma `/mine` ane `/admin` **pehla** `/:reviewId` thi — nahi to "mine" ek reviewId samjase.
- Website rating **integer** only; product/seller **half star**.
- Seller review: owner cannot review own store; one review per user per store.
- Product create: product must exist.
- Seller public list: seller must be **approved**.
- Admin website visibility messages: exactly `Review hidden` or `Review shown` (isHidden par depend).
- Delete website/product review: Cloudinary files pan delete (errors ignore).

## 10. Common errors and their meaning

| Message | Kem aave | Fix |
|---------|----------|-----|
| `Review not found` | Wrong id, hidden (public get), ke bijo user | Sacho id; user only own update/delete |
| `Product not found` | Galat productId | Active product id moklo |
| `Product review not found` | Id galat ke seller scope bahar | Seller manage ma only own products |
| `Approved store not found` | Seller missing / not approved | Approved sellerId |
| `You cannot review your own store` | Seller user == logged-in user | Customer account thi review |
| `You have already reviewed this store` | Duplicate unique index | PATCH existing review |
| `Seller review not found` | Galat reviewId ke owner nathi | Own review id |
| `Store review not found` | Seller manage ma review aeni store par nathi | Valid manage id |
| `Invalid review ID` / `Invalid ID` | 24-char hex na hoy | Valid Mongo ObjectId |
| `Invalid seller ID` / `Invalid review ID` (400 seller service) | Malformed id before DB | Valid ids |
| `You can add up to 4 photos` | Media limit | Image count ghatavo |
| `You can add 1 video` | Second video | Ek j video |
| `At least one field is required` | Empty PATCH body | Ek field update moklo |
| `Rating must be a whole number from 1 to 5` | Website non-integer | 1–5 int |
| `Rating must be in half-star steps` | 0.25 etc. | 0.5 step |
| `Validation failed` | Zod | Schema mujab body |

## 11. Yaad rakhva jevi vaato

- Tri alag modules — mix up URLs na karo: `/reviews` ≠ `/product-reviews` ≠ `/seller-reviews`.
- Website = admin moderation; product + seller = **seller** moderation (aapni scope ma).
- Media fakta website ane product par; seller review text-only.
- Error messages ane response messages **stable** rakho — frontend depend kare.
- `isHidden` ne "delete" na samjo — document DB ma che, public thi chhupay.
- Docs 01–11 jem aa file Roman Gujarati ma che — learn mate step + API table vaparo.