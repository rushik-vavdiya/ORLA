# 08 — Cart ane Wishlist

## 1. Aa module shu kaam kare che?

**Cart (server)** logged-in customer mate shopping cart manage kare che:
product add, quantity badal, item remove, cart clear.
Prices ane stock **read time** par product/variant thi fari calculate thay che — Mongo cart ma sirf `productId`, `variantId`, ane `quantity` save thay che.

**Guest cart (client)** — login vagar pan bag use thai shake.
Storefront `localStorage` (`orla-guest-cart`) ma lines rakh che (title, price snapshot, quantity…).
API `/cart` routes **haju authenticate** joiye — guest lines server par nathi.
Login / Google login pachhi client guest lines ne server cart ma **merge** kare, pachi guest storage clear.

**Checkout** haju signed-in user mate — guest bag open kari shake, pan place order pehla sign-in.

**Wishlist** module user ne products “save for later” rakhva devi che.
Ek user ek product ek j vakhat wishlist ma hoi shake (unique index).
Admin badha users ni wishlist rows list kari shake che.
Wishlist **guest mate nathi** — save icon sign-in ma lai jaye.

## 2. Real life example

### Signed-in
Ravi login kare che.
Te shirt `POST /cart/items` thi cart ma nakhe — variant hoy to `variantId` mokle.
`GET /cart` par title, image, `pricePaise`, `available` (stock enough che ke nai) jove che.
Pachi te j shirt wishlist ma pan save kare: `POST /wishlist` with `productId`.
Checkout pachhi order module cart use kare; wishlist order sathe auto clear nathi thati.

### Guest
Meera login vagar product page par size select kari “Add to bag” dabe.
Item `localStorage` guest cart ma jaye; navbar bag count vadhe; drawer ma line dekhay.
Checkout par “Sign in to checkout” — login pachhi guest lines server `POST /cart/items` thi merge thay, pachi `/order` chalavu.

## 3. Files list

### Cart (server)
| File | Job |
|------|-----|
| `cart.routes.js` | `/cart` routes — auth required |
| `cart.controller.js` | `asyncHandler` + `sendResponse` |
| `cart.service.js` | Purchasable check, stock, getCart totals |
| `cart.model.js` | One cart per user, embedded items |
| `cart.validation.js` | Zod: add, update, itemId param |

### Cart (client — guest + Redux)
| File | Job |
|------|-----|
| `client/shared/utils/guestCart.js` | `localStorage` read/write, merge payload |
| `client/shared/redux/thunks/cart.thunk.js` | Guest vs API branch; `mergeGuestCartThunk` |
| `client/shared/redux/slices/cart.slice.js` | Cart state; login/google reset → merge |
| `client/apps/customer/.../CartInitializer.jsx` | Boot: guest hydrate **or** merge + `getCart` |
| `ProductPurchasePanel.jsx` / `ProductCard.jsx` | Add to bag without forcing login |
| `Navbar.jsx` / `CartDrawer.jsx` | Guest bag open; checkout → login if guest |

### Wishlist
| File | Job |
|------|-----|
| `wishlist.routes.js` | `/wishlist` + admin `/wishlist/admin` |
| `wishlist.controller.js` | Thin handlers |
| `wishlist.service.js` | Add/remove/clear + admin pagination |
| `wishlist.model.js` | userId + productId, unique pair |
| `wishlist.validation.js` | Zod schemas |

## 4. Full process step by step

### Cart GET
1. Bearer token → `authenticate`.
2. `Cart.findOne({ user })` + populate `items.product`.
3. Cart nathi → `{ items: [], subtotalPaise: 0, totalItems: 0 }`.
4. Variant ids collect kari `Variant.find` thi batch load.
5. Daro item mate `buildCartLine` — inactive product ke invalid price → line skip (DB ma hoy to pan response ma nathi).
6. `subtotalPaise` ane `totalItems` sum.

### Cart ADD (POST items)
1. Zod: `productId`, optional `variantId`, `quantity` 1–99.
2. `loadPurchasableProductAndVariant`: active product, variant rules, valid price.
3. `getOrCreateCart` (upsert; duplicate key race handle).
4. Same product + same variant line hoy to quantity merge; nai to navi line push.
5. `validateStock` before save.
6. `cart.save()` → `getCart` return.

### Cart UPDATE quantity
1. Cart must exist — nathi to `404 Cart not found`.
2. `cart.items.id(itemId)` — nathi to `404 Cart item not found`.
3. Product/variant fari validate + stock check.
4. Save → refreshed cart.

### Cart REMOVE one line
1. Invalid `itemId` ObjectId → `400 Invalid cart item ID`.
2. Subdocument `deleteOne()` + save.

### Cart CLEAR
1. Cart nathi → empty summary (create nathi karto).
2. `items = []` save → `getCart`.

### Guest cart (client only)
1. `auth.user` nathi → thunks `guestCart.js` use kare (API call nathi).
2. Add: same product+variant line merge; snapshot `title`, `slug`, `image`, `name`, `pricePaise`, stock fields.
3. Update / remove / clear: `localStorage` update → Redux cart shape `{ items, subtotalPaise, totalItems }`.
4. `CartInitializer`: guest → `replaceCart(readGuestCart())`.
5. Login / Google login: Redux cart reset → `mergeGuestCartThunk` → daro guest line mate `POST /cart/items` (fail lines skip) → `clearGuestCart` → `GET /cart`.
6. Checkout link: guest → `/login` with `state.from = '/order'`; signed-in → `/order`.

### Wishlist GET
1. `Wishlist.find({ userId })` populate product, newest first.

### Wishlist ADD
1. Active product `_id` check — nathi to `404 Product not found or unavailable`.
2. `findOneAndUpdate` upsert `$setOnInsert` — duplicate add safe.

### Wishlist REMOVE / CLEAR
1. `deleteOne` ke `deleteMany` → always `getWishlist` return (array).

### Admin list wishlists
1. `authorizeRoles('admin')`.
2. Query `page` (default 1), `limit` (default 10, max 100).
3. Populate user (`name`, `email`) ane product fields.

## 5. Flow diagram

```text
POST /api/v1/cart/items   (signed-in only)
  -> authenticate -> validate body
  -> addToCart -> loadPurchasableProductAndVariant
  -> getOrCreateCart -> merge or push -> save -> getCart
  -> 200 "Item added to cart" { items, subtotalPaise, totalItems }
```

```text
Guest "Add to bag"
  -> addToCartThunk (no user)
  -> addGuestCartItem -> localStorage orla-guest-cart
  -> Redux cart updated (same shape as API cart)

Login / Google login
  -> mergeGuestCartThunk
  -> for each guest line: POST /cart/items (Bearer)
  -> clearGuestCart -> GET /cart
```

```mermaid
flowchart LR
  A[Signed-in client] --> B[cart.routes]
  B --> C[authenticate]
  C --> D[validate Zod]
  D --> E[controller]
  E --> F[service]
  F --> G[(Cart embedded)]
  F --> H[(Product / Variant)]

  I[Guest client] --> J[guestCart.js localStorage]
  J --> K[Redux cart]
  L[Login] --> M[mergeGuestCartThunk]
  M --> B
  M --> J
```

## 6. API list

| Method | URL | Kon | Shu | Body/Query | Response |
|--------|-----|-----|-----|------------|----------|
| GET | `/api/v1/cart` | Signed-in | Cart with live prices | — | `200 Cart fetched successfully` → `{ items, subtotalPaise, totalItems }` |
| POST | `/api/v1/cart/items` | Signed-in | Add / merge line | `productId`, `variantId?`, `quantity` | `200 Item added to cart` → same cart shape |
| PATCH | `/api/v1/cart/items/:itemId` | Signed-in | Quantity change | `quantity` | `200 Cart item updated` → cart shape |
| DELETE | `/api/v1/cart/items/:itemId` | Signed-in | Remove line | — | `200 Cart item removed` → cart shape |
| DELETE | `/api/v1/cart` | Signed-in | Clear all lines | — | `200 Cart cleared successfully` → cart shape |
| GET | `/api/v1/wishlist` | Signed-in | My wishlist | — | `200 Wishlist fetched successfully` → array of wishlist docs + populated `productId` |
| POST | `/api/v1/wishlist` | Signed-in | Save product | `productId` | `200 Product added to wishlist` → wishlist array |
| DELETE | `/api/v1/wishlist` | Signed-in | Clear wishlist | — | `200 Wishlist cleared successfully` → array (empty) |
| DELETE | `/api/v1/wishlist/:productId` | Signed-in | Remove one | — | `200 Product removed from wishlist` → array |
| GET | `/api/v1/wishlist/admin` | Admin | All wishlists | `page`, `limit` | `200 Wishlists fetched successfully` → `{ wishlists, pagination }` |

Standard wrapper: `{ success, statusCode, message, data, requestId }`.

### Cart line object (`data.items[]`)
| Field | Meaning |
|-------|---------|
| `itemId` | Cart subdocument id (PATCH/DELETE param) |
| `productId`, `variantId` | Catalog refs (`variantId` null for no-variant products) |
| `title`, `slug`, `image`, `name`, `sku` | Display |
| `pricePaise`, `quantity`, `lineTotalPaise` | Money in paise |
| `trackInventory`, `stockQuantity` | Stock metadata |
| `available` | false jyare tracked stock < quantity |

## 7. Code explanation

### loadPurchasableProductAndVariant (cart)

- `Variant.exists({ productId })` decide kare: variant collection che ke product-only pricing.
- Variant product par `variantId` moklse to `400 This product has no variants`.
- Variant wala product par `variantId` vagar to `400 Variant ID is required for products with variants`.
- `toBuyable()` variant row ne cart/order mate same shape aape.

### getOrCreateCart duplicate key

- Be requests ek sathe upsert kare to Mongo `11000` — pachi existing cart `findOne` thi return.

### Wishlist upsert

```javascript
await Wishlist.findOneAndUpdate(
  { userId, productId },
  { $setOnInsert: { userId, productId } },
  { upsert: true, new: true, runValidators: true }
);
```

- User varamvar same product add kare to pan ek j document — error nathi.

## 8. Database model

### Cart (`Cart`)
| Field | Meaning |
|-------|---------|
| `user` | ObjectId → User, **unique** (`uniq_cart_user`) |
| `items[]` | Embedded lines |
| `items[].product` | ObjectId → Product, required |
| `items[].variant` | ObjectId or `null` (no separate variants) |
| `items[].quantity` | 1–99 |
| `items[]._id` | Subdocument id = API `itemId` |
| `createdAt`, `updatedAt` | timestamps |

### Wishlist (`Wishlist`)
| Field | Meaning |
|-------|---------|
| `userId` | ObjectId → User |
| `productId` | ObjectId → Product |
| Unique index | `(userId, productId)` name `uniq_wishlist_user_product` |
| `createdAt`, `updatedAt` | timestamps |

## 9. Important rules / edge cases

- Cart **ek document per user** — items embedded, not separate collection.
- GET cart cart create **nathi** karto; ADD cart create kare.
- Quantity hamesha **1–99** (Zod + service `assertValidQuantity`).
- Stock: `trackInventory` false hoy to stock check skip; true hoy ane `stockQuantity < quantity` → `409 Insufficient stock`.
- Inactive ke missing product lines GET par **silently skip** — subtotal ma count nathi.
- Variant products: `variantId` body ma required (validation optional pan service enforce kare).
- PATCH/REMOVE cart item: cart pehla thi exist joie — empty user without cart doc → `404 Cart not found`.
- Clear cart: no document → empty summary, `404` nathi.
- Wishlist remove: row nathi to pan empty/same list return (error nathi).
- Money: **paise** (integer), rupees nathi.

## 10. Common errors

| Message | Kem | Fix |
|---------|-----|-----|
| `Authentication required` | Token missing/invalid | Login |
| `Validation failed` | Zod (bad ObjectId, quantity range) | Correct body/params |
| `Invalid cart item ID` | Bad `itemId` param | Use `itemId` from GET cart |
| `Quantity must be between 1 and 99` | Service quantity check | 1–99 integer |
| `Invalid product or variant ID` | Bad Mongo id | 24-char hex ids |
| `Product not found or unavailable` | Inactive/missing product | Active product |
| `This product has no variants` | variantId sent for simple product | Omit variantId |
| `Variant ID is required for products with variants` | Missing variantId | Send correct variantId |
| `Product variant not found` | Wrong variant for product | Valid variant |
| `This product has no purchasable options` | No valid product price | Catalog fix |
| `Product has an invalid price` | Variant price invalid | Catalog fix |
| `Insufficient stock` | Tracked stock low | Lower quantity |
| `Cart not found` | Update/delete without cart doc | Add item first |
| `Cart item not found` | Wrong/stale itemId | Refresh GET cart |
| `Invalid product ID` | Wishlist bad id | Valid productId |

## 11. Yaad rakhva jevi vaato

- Server cart routes badha **authenticate** pachhi — Mongo guest cart **nathi**; guest bag **client `localStorage`** par che.
- Guest add mate UI product/variant snapshot mokle (`pricePaise` add-time); signed-in `GET /cart` live price/stock fari calculate kare.
- Login merge: unavailable lines skip thai shake; successful lines server cart ma jaye, pachi guest key clear.
- Checkout / wishlist / addresses haju **sign-in** joiye — guest only browse + bag.
- API cart line id = **`itemId`** (subdocument `_id`), product id nathi. Guest `itemId` = `guest-…` string (server ObjectId nathi).
- After add/update/remove/clear, response **full cart** — frontend local state replace kari shakay.
- Order module checkout mate cart use kare; aa modules order create nathi karti.
- Wishlist ane cart alag — wishlist ma quantity nathi, sirf product save; wishlist guest nathi.
- Admin wishlist: `GET /wishlist/admin` with pagination; customer route `GET /wishlist`.
- Cache middleware user-specific routes par cart/wishlist include kare — behaviour change karta doc check karo.