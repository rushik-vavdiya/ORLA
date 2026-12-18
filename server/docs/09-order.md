# 09 — Order module

## 1. Aa module shu kaam kare che?

Customer cart mathi order create kare, cancel kari shake.
Seller confirm/process/cancel + shipping label PDF.
Delivery partner barcode/order number scan kari status aagad vadhare.
Admin badha orders + overview charts joi shake.
Stock reduce/restore transactions ma thay. Live socket updates `announceOrder` thi.

## 2. Real life example

Meena cart bhari ne address select kare → order create (athva payment checkout path).
Seller confirm → process → label print.
Rider QR/barcode scan → shipped → out_for_delivery → delivered.
Customer pending/confirmed/processing ma cancel kari shake; stock wapas.

## 3. Files list

| File | Job |
|------|-----|
| `order.routes.js` | Customer / seller / delivery / admin URLs |
| `order.controller.js` | Handlers + PDF attachment for label |
| `order.service.js` | Create, totals, status, stock, delivery advance |
| `order.model.js` | Order schema |
| `order.validation.js` | Zod |
| `order.label.js` | PDFKit + bwip-js shipping label |
| `order.live.js` | Socket announce to rooms |

## 4. Full process step by step

### Create order
1. Address ownership check.
2. Cart items → products/variants load.
3. Stock enough? Transaction ma stock reduce.
4. Totals: line totals + shipping **6000 paise (₹60)**.
5. Estimated delivery = today + **7** days.
6. Delivery job open (assignment) + live announce.
7. Cart clear (create path).

### Status flow
- Per-seller item stages: pending → confirmed → processing → shipped → out_for_delivery → delivered.
- Overall `orderStatus` items mathi rollup.
- Customer cancel: only pending/confirmed/processing + stock restore.

### Delivery scan
1. Partner accepted job + same area rules.
2. Advance only allowed next step (`shipped` / `out_for_delivery` / `delivered`).

**RISK:** transactions, stock, status rollup — code comments only; math same.

## 5. Flow diagram

```text
Cart + Address → createOrder (transaction + stock)
  → Order + DeliveryAssignment
  → announceOrder (socket rooms)

Seller: confirm → process → label PDF
Delivery: scan → shipped → out_for_delivery → delivered
```

## 6. API list

| Method | URL | Kon | Shu | Body/Query | Response |
|--------|-----|-----|-----|------------|----------|
| POST | `/api/v1/orders` | Customer | Create | addressId, ... | 201 order |
| GET | `/api/v1/orders` | Customer | My orders | page, limit | list |
| GET | `/api/v1/orders/:orderId` | Owner | One | — | order |
| PATCH | `/api/v1/orders/:orderId/cancel` | Owner | Cancel | — | order |
| GET | `/api/v1/orders/admin` | Admin | All | page | list |
| GET | `/api/v1/orders/admin/overview` | Admin | Charts | filters | overview |
| GET | `/api/v1/orders/seller` | Seller | Own lines | page, search | list |
| GET | `/api/v1/orders/seller/:orderId` | Seller | Detail | — | order |
| PATCH | `/api/v1/orders/seller/:orderId/confirm` | Seller | Confirm | — | order |
| PATCH | `/api/v1/orders/seller/:orderId/process` | Seller | Process | — | order |
| PATCH | `/api/v1/orders/seller/:orderId/cancel` | Seller | Cancel items | `{ reason }` | order |
| GET | `/api/v1/orders/seller/:orderId/label` | Seller | PDF label | — | PDF file |
| GET | `/api/v1/orders/delivery/:orderId` | Delivery | Scan detail | — | order |
| GET | `/api/v1/orders/delivery/number/:orderNumber` | Delivery | Find id | — | `{ orderId }` |
| PATCH | `.../shipped` / `out-for-delivery` / `delivered` | Delivery | Advance | — | order |

## 7. Code explanation

```javascript
const SHIPPING_FEE_PAISE = 6000 // ₹60
const CANCELLABLE_STATUSES = ['pending', 'confirmed', 'processing']
```

- Shipping ane cancel rules named constants — values same rakhva.

```javascript
return res.attachment(fileName).send(pdf)
```

- Label JSON nathi — binary PDF response.

## 8. Database model (main)

| Field | Meaning |
|-------|---------|
| `orderNumber` | Human + barcode id |
| `user` | Customer |
| `items[]` | product, seller, qty, prices, sellerStatus |
| `shippingAddress` | Snapshot copy |
| `orderStatus` / `paymentStatus` | Overall |
| `subtotalPaise` / `shippingFeePaise` / `totalPaise` | Money |
| `estimatedDeliveryAt` | ETA |

## 9. Important rules / edge cases

- Stock 0 / insufficient → order nathi banta.
- Shipping fixed ₹60.
- Multi-seller order: each seller own item statuses.
- Label PDF uses FRONTEND_URL / LABEL_SITE_URL for QR.
- Live update fail → order request fail nathi thati.

## 10. Common errors

| Message | Kem | Fix |
|---------|-----|-----|
| Stock / cart empty style errors | Cart invalid | Fix cart |
| Cancel not allowed | Wrong status | Wait / contact seller |
| Delivery advance rejected | Wrong step / no job | Accept job, scan order |
| 403 seller/delivery | Role/approval | Approved account |

## 11. Yaad rakhva jevi vaato

- Money = paise.
- Transaction + stock = risky zone.
- Payment checkout path order create payment module ma pan thay.
- Socket event room updates `order.live.js`.
- PDF label special response (not sendResponse JSON).
