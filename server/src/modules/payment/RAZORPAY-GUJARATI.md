# ORLA માં Razorpay Payment — સમજાવટ (Gujarati)

આ ફાઇલ Razorpay payment module ની **પૂરી પ્રક્રિયા** સમજાવે છે.  
જે technical શબ્દો Gujarati માં સ્પષ્ટ ન થાય (જેમ કે `API`, `webhook`, `signature`), તે English માં જ રાખ્યા છે.

---

## 1) આ module શું કરે છે?

Checkout પર customer **address + products + amount** review કરે, પછી payment પસંદ કરે:

| પસંદગી | શું થાય |
|--------|---------|
| **Cash on delivery (COD)** | Order તરત બને — પૈસા delivery વખતે |
| **Pay online (Razorpay)** | પહેલા Razorpay માં pay → સફળ પછી જ order બને |

Online payment સફળ થાય ત્યારે:

1. ORLA order બને છે (`paymentMethod = razorpay`, `paymentStatus = paid`)  
2. Transaction history માં નવી row સેવ થાય છે  
3. Customer `/profile/payments` પર history જુએ છે  
4. Admin `/admin/payments` પર **સફળ payments** જુએ છે  

બધો Razorpay-સંબંધિત server code અહીં છે:

`server/src/modules/payment/`

---

## 2) `.env` માં શું મૂકવું?

`server/.env` ફાઇલમાં (Razorpay Dashboard → API Keys થી):

```env
RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxx
```

- **Test keys** થી શરૂઆત કરો (`rzp_test_...`)  
- **Live keys** પછી production માટે મૂકો  
- `KEY_SECRET` ક્યારેય frontend / GitHub પર ન મૂકો — ફક્ત server `.env` માં  

Keys વગર server ચાલે છે, પણ payment API કહેશે: Razorpay configured નથી.

Keys મૂક્યા પછી **server restart** કરો.

---

## 3) Folder માં કઈ files છે?

| File | કામ |
|------|-----|
| `razorpay.client.js` | Razorpay SDK + signature verify |
| `payment.model.js` | MongoDB માં transaction history |
| `payment.service.js` | Checkout create/verify + order-pay create/verify + list |
| `payment.controller.js` | HTTP request → service |
| `payment.validation.js` | Zod validation |
| `payment.routes.js` | `/api/v1/payments/...` routes |

---

## 4) Customer ની પૂરી flow (step by step)

Bag → **Checkout** (`/order`) પર:

1. Delivery address પસંદ  
2. Products + amount review  
3. Payment method: **COD** અથવા **Pay online**

### Option A — Cash on delivery

1. Customer **Place COD order** દબાવે  
2. `POST /api/v1/orders` → `{ addressId, paymentMethod: "cod" }`  
3. Order બને: `paymentMethod = cod`, `paymentStatus = pending`  
4. પૈસા delivery વખતે લેવાય (rider assignment માં `codPaise`)

### Option B — Pay online (મુખ્ય Razorpay flow)

**પહેલા pay, પછી order** — unpaid online order નહીં બને.

#### Step B1 — Checkout payment create
Frontend: `POST /api/v1/payments/checkout/create` → `{ addressId }`

Server:

1. Cart + address થી **quote** (subtotal + shipping) કાઢે  
2. Razorpay પર નવો **Razorpay Order** બનાવે  
3. MongoDB માં Payment row: `status = created`, `order = null`, `addressId` સેવ  
4. Response: `keyId`, `razorpayOrderId`, `amountPaise`, …

#### Step B2 — Razorpay Checkout popup
Browser માં Razorpay ખૂલે (UPI / card / netbanking…).  
Customer details ભરે અને pay કરે.

#### Step B3 — Verify + create order (સૌથી મહત્વનું)
Frontend: `POST /api/v1/payments/checkout/verify`  
`addressId`, `razorpayOrderId`, `razorpayPaymentId`, `razorpaySignature`

Server:

1. **Signature** check (HMAC SHA256) — fake payment નહીં ચાલે  
2. **ORLA order બનાવે** — `paymentMethod = razorpay`, `paymentStatus = paid`  
3. Payment row → `status = paid`, `order` link, `paidAt`  
4. Cart clear થાય (order create સાથે)

#### Step B4 — History
Customer: **Profile → Payments**  
`GET /api/v1/payments/me`

---

## 5) જૂની / optional flow — existing unpaid order પર pay

જો કોઈ order પહેલેથી બનેલો હોય અને `paymentStatus = pending` હોય (legacy), તો:

| Method | Path | અર્થ |
|--------|------|------|
| POST | `/payments/create` | `{ orderId }` — Razorpay order ખોલો |
| POST | `/payments/verify` | Signature verify → order `paid` |

નવા online checkout માટે **checkout/create + checkout/verify** વાપરો.

---

## 6) Admin શું જુએ છે?

Admin sidebar → **Sales → Payments**  
`GET /api/v1/payments/admin`  
`GET /api/v1/payments/admin/overview` (graphs / summary)

ફક્ત **successful (`paid`)** payments:

- Paid at (સમય)  
- Order number  
- Customer name / email  
- Method (upi / card / …)  
- Razorpay payment id  
- Amount  

---

## 7) API ની સંક્ષિપ્ત યાદી

| Method | Path | કોણ | અર્થ |
|--------|------|------|------|
| GET | `/payments/config` | logged-in | Razorpay on/off |
| POST | `/payments/checkout/create` | customer | Cart quote → Razorpay order (order હજુ નથી) |
| POST | `/payments/checkout/verify` | customer | Pay verify → **ORLA order create** |
| POST | `/payments/create` | customer | Existing order માટે Razorpay ખોલો |
| POST | `/payments/verify` | customer | Existing order payment confirm |
| GET | `/payments/me` | customer | પોતાની history |
| GET | `/payments/admin` | admin | સફળ payments |
| GET | `/payments/admin/overview` | admin | Dashboard graphs |

Order create (COD):

| Method | Path | Body |
|--------|------|------|
| POST | `/orders` | `{ addressId, paymentMethod: "cod" }` |

`paymentMethod: "razorpay"` સીધું order API પર મોકલીને unpaid online order **બનાવી શકાતું નથી** — ફક્ત checkout verify પછી.

---

## 8) Test કેવી રીતે કરવું?

1. `.env` માં **test** keys મૂકો, server restart  
2. Customer login → bag માં item → Checkout (`/order`)  
3. Address + items review કરો  
4. **COD** પસંદ → Place COD order → order list માં `pending` payment  
5. **Pay online** પસંદ → Pay online → Razorpay test card / UPI  
6. Success પછી:  
   - Order બનેલો + Payment = `paid`  
   - `/profile/payments` માં નવી row  
   - Admin `/admin/payments` માં નવી row  

Razorpay test cards: Razorpay Dashboard → Test payments.

---

## 9) મહત્વની security વાતો

- Secret key **ફક્ત server** પર  
- Frontend ફક્ત `keyId` (public) વાપરે  
- પૈસા મળ્યા કે નહીં તે **verify signature** પર નક્કી થાય — Checkout બંધ થવું પૂરતું નથી  
- Online: order **verify પછી જ** બને — cancel/fail થયે order નહીં  
- Same address + amount માટે open checkout session reuse થઈ શકે  

---

## 10) સામાન્ય સમસ્યાઓ (troubleshooting)

| સમસ્યા | શું check કરવું |
|--------|------------------|
| “Razorpay is not configured” | `.env` keys + server restart |
| Checkout ખૂલે નહીં | Internet / script block / browser console |
| Verify fail / invalid signature | Wrong secret, અથવા response બદલાઈ ગયું |
| Admin list ખાલી | હજુ કોઈ `paid` payment નથી; test payment પૂરું કરો |
| Amount ખોટું | Checkout quote `totalPaise` (₹ × 100) Razorpay ને મોકલાય છે |
| Online પછી order નથી | `checkout/verify` fail થયું કે cancel — console / network જુઓ |

---

## 11) ટૂંકમાં યાદ રાખો

**COD:** Review → Place COD order → Order (pay later on delivery).

**Online:** Review → Pay online → Razorpay pay → Server verify signature → **Create order (paid)** → Customer history + admin payments.

આ જ આ module ની આખી વાત છે.
