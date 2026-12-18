# 00 — START HERE (ORLA server)

Aa file thi shuru karo. Pehla big picture, pachi `01-auth.md` thi module-by-module.

## 1. Request kem travel kare che?

```text
Client (browser / app)
    |
    v
Express app.js
  → logger, JSON body, cookie-parser
  → Helmet, CORS, rate limit, gzip, cache-bust
    |
    v
/api/v1/...  (v1.routes.js → module routes)
    |
    v
Middleware (authenticate, roles, validate Zod, multer…)
    |
    v
Controller  (req vaghe, service call, sendResponse)
    |
    v
Service  (business logic + MongoDB / Cloudinary / Razorpay)
    |
    v
Model (Mongoose schema) → MongoDB
    |
    v
JSON response { success, statusCode, message, data?, requestId }
   OR errorMiddleware { success:false, statusCode, message, errors?, requestId }
```

Live updates: HTTP server sathe Socket.IO (`config/socket.js`). Event name: `live:update`.

## 2. Folder structure

```text
server/
  .env / .env.example
  package.json          # "type": "module"
  scripts/              # seed helpers (rewrite scope bahar)
  docs/                 # aa Gujarati (Roman) guides
  src/
    server.js           # connect DB, listen, socket, warm cache
    app.js              # Express middleware chain
    routes/v1.routes.js # mounts all modules
    config/             # env, db, security, logger, cloudinary, google, socket
    middlewares/        # auth, validate, upload, error, cache…
    utils/              # asyncHandler, ApiError, ApiResponse, sendResponse
    modules/            # auth, user, address, seller, product, …
```

Har module pattern:

| File | Job |
|------|-----|
| `*.routes.js` | URL + middleware + controller |
| `*.controller.js` | req → service → response |
| `*.service.js` | asli logic |
| `*.model.js` | schema |
| `*.validation.js` | Zod |

## 3. Server kevi rite chalavu

```bash
cd server
cp .env.example .env   # values bharo
npm install
npm run dev            # node --watch src/server.js
```

Health check: `GET http://localhost:5000/health`  
API base: `http://localhost:5000/api/v1`

## 4. .env variables (names only — secrets nathi)

| Variable | Shu mate |
|----------|----------|
| `PORT` | HTTP port (default 5000) |
| `NODE_ENV` | development / production / test |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_ACCESS_SECRET` | Access JWT sign/verify (min 32 chars) |
| `JWT_ACCESS_EXPIRES_IN` | Access token lifetime (default `1h`) |
| `REFRESH_TOKEN_EXPIRES_DAYS` | Refresh cookie/session days (default 7) |
| `FRONTEND_URL` | CORS + Origin checks + cookies |
| `LABEL_SITE_URL` | Optional QR URL on shipping labels |
| `COOKIE_SAME_SITE` | `lax` / `strict` / `none` |
| `CLOUDINARY_CLOUD_NAME` | Image/video host |
| `CLOUDINARY_API_KEY` | Cloudinary key |
| `CLOUDINARY_API_SECRET` | Cloudinary secret |
| `GOOGLE_CLIENT_ID` | Google login (optional) |
| `MAIL_HOST` | SMTP host (newsletter, contact reply, password-reset OTP) |
| `MAIL_PORT` | SMTP port (optional) |
| `MAIL_PASSWORD` | SMTP password (optional) |
| `MAIL_FROM_EMAIL` | From address (optional) |
| `MAIL_FROM_NAME` | From name (optional) |
| `RAZORPAY_KEY_ID` | Razorpay public key (optional at boot) |
| `RAZORPAY_KEY_SECRET` | Razorpay secret (optional at boot) |

## 5. Docs index

| File | Topic |
|------|--------|
| `01-auth.md` | Auth beginner guide: login, Google, refresh, logout, OTP reset + har function kevi rite lakho/use |
| `02-token-and-security.md` | JWT, cookies, middleware, Helmet, CORS, rate limit |
| `03-user-and-address.md` | Register, profile, addresses |
| `04-seller.md` | Seller apply/approve/dashboard |
| `05-category.md` | Category tree |
| `06-product.md` | Products catalogue |
| `07-variants-inventory.md` | Variants + stock |
| `08-cart-and-wishlist.md` | Cart + wishlist |
| `09-order.md` | Orders, labels, delivery scan |
| `10-payment.md` | Razorpay |
| `11-delivery.md` | Partners + assignments |
| `12-reviews.md` | Product / seller / site reviews |
| `13-admin.md` | Admin dashboard |
| `14-upload-and-cloudinary.md` | Uploads |
| `15-socket-realtime.md` | Socket.IO |
| `16-email-newsletter-contact.md` | Mail, newsletter, contact |

## 6. Important yaad

- Frontend `client/` aa rewrite thi **touch nathi** thatu — API contract same.
- Error messages ane field names badalshe to UI tootey.
- Paise integers (₹60 shipping = 6000 paise).
- Roles: `customer` | `seller` | `admin` | `delivery`.
- Forgot/reset password: `POST /auth/forgot-password` → OTP email → verify → reset (`01-auth.md`).

Shubh shuruat — have `01-auth.md` vagho.
