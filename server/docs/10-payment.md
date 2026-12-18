# 10 — Payment module (Razorpay)

## 1. Aa module shu kaam kare che?

Online payment Razorpay thi.
Be flows: (1) checkout pehla cart quote pay → verify pachi order create,
(2) already bani order mate pay → verify → paid mark.
Admin payment list + overview. Config endpoint batave Razorpay on/off.

## 2. Real life example

Meena checkout par address choose kare.
`POST /payments/checkout/create` Razorpay order aape (amount = cart + shipping).
Razorpay UI ma pay kare.
Frontend `checkout/verify` signature sathe call kare → ORLA order create + payment captured.

## 3. Files list

| File | Job |
|------|-----|
| `payment.routes.js` | config, checkout, create, verify, me, admin |
| `payment.controller.js` | Thin handlers |
| `payment.service.js` | Quote, Razorpay create, signature verify, lists |
| `payment.model.js` | Payment schema |
| `payment.validation.js` | Zod |
| `razorpay.client.js` | SDK + signature helper |

## 4. Full process step by step

### Checkout create
1. Validate addressId.
2. `getCheckoutQuote` (order service) — cart totals.
3. Reuse open Payment same address+amount if exists.
4. Create Razorpay order + Payment doc (pending).
5. Return key id + razorpayOrderId for Checkout.js.

### Checkout verify
1. Verify HMAC signature (`razorpay_order_id|payment_id`).
2. Mark payment paid.
3. `createOrder` call — stock/order logic order module.
4. Link payment ↔ order.

### Pay existing order
1. Order unpaid + belongs to user.
2. Create Razorpay order for `totalPaise`.
3. Verify → update Order.paymentStatus.

**RISK:** signature + status transitions — do not “simplify” verify logic.

## 5. Flow diagram

```text
Cart quote → Razorpay order → Client pays → verify signature
  → Payment paid → createOrder (checkout path)
OR
Existing Order → Razorpay → verify → order.paymentStatus = paid
```

## 6. API list

| Method | URL | Kon | Shu | Body | Response |
|--------|-----|-----|-----|------|----------|
| GET | `/api/v1/payments/config` | Signed-in | Razorpay enabled? | — | `{ razorpayEnabled }` |
| POST | `/api/v1/payments/checkout/create` | Customer | Start checkout pay | `{ addressId }` | Razorpay + payment |
| POST | `/api/v1/payments/checkout/verify` | Customer | Verify + create order | razorpay ids + signature | order + payment |
| POST | `/api/v1/payments/create` | Customer | Pay order | `{ orderId }` | Razorpay order |
| POST | `/api/v1/payments/verify` | Customer | Verify order pay | razorpay fields | payment |
| GET | `/api/v1/payments/me` | Customer | History | page, limit | list |
| GET | `/api/v1/payments/admin` | Admin | Paid list | filters | list |
| GET | `/api/v1/payments/admin/overview` | Admin | Overview | dates... | stats |

## 7. Code explanation

```javascript
verifyPaymentSignature(...) // razorpay.client.js
```

- Server secret thi signature check — client trust nathi.
- Fail → payment capture nathi thatu.

## 8. Database model

| Field | Meaning |
|-------|---------|
| `user` / `order` | Links |
| `orderNumber` | Snapshot |
| `provider` | razorpay |
| `amountPaise` / `currency` | Money |
| `status` | pending / paid / failed... |
| `razorpayOrderId` / `razorpayPaymentId` | Provider ids |
| `method` / `paidAt` | Meta |

## 9. Important rules / edge cases

- `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` optional at boot; APIs need both.
- Amounts paise integers.
- Checkout reuses open session same address+amount.
- Never skip signature verify.

## 10. Common errors

| Message | Kem | Fix |
|---------|-----|-----|
| Razorpay not configured style | Missing env | Set keys |
| Invalid address / order | Ownership | Sachu id |
| Signature invalid | Tamper / wrong secret | Check keys + payload |
| Already paid | Duplicate verify | Show success |

## 11. Yaad rakhva jevi vaato

- Checkout = pay first, order second.
- Signature verify = security heart.
- Money paise.
- Admin overview aggregations risky — leave math.
- Existing `RAZORPAY-GUJARATI.md` in module folder = extra Gujarati notes (optional).
