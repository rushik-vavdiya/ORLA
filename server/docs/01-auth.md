# 01 — Auth module (beginner guide)

Aa file **navi shuruat** thi samjavani che.
Pehla idea, pachi files, pachi har function — **shu lakhyu, kem lakhyu, kevi rite use**.

---

## 0. Beginner mate pehla 5 words

| Word | Simple meaning |
|------|----------------|
| **Route** | URL + HTTP method (POST /login). Browser ahiya hit kare. |
| **Controller** | Request sambhale → service call → JSON / cookie mokle. |
| **Service** | Asli kaam (DB check, password, OTP, tokens). |
| **Validation (Zod)** | Body galat shape hoy to pehla j error — DB sudhi nathi jatu. |
| **Token / Session** | Login pachi “ID card”. Access = short; refresh = cookie ma long. |

**Ek line flow (hamesha same):**

```text
Browser → Route → (limiter + Zod) → Controller → Service → MongoDB / Email
                                                      ↓
                                              Controller → JSON (+ cookie)
```

**Aa module shu kare?**
- Login (email+password / Google)
- Token refresh + logout
- Forgot password: email → OTP → navo password

**Aa module shu nathi kare?**
- Navo account banavu → `POST /users/register` (`03-user-and-address.md`)
- Login pachi password badlavu → `PATCH /users/me/password` (users module)

---

## 1. Real life example (Ramesh)

### Login
1. Ramesh email + password lakhe.
2. Server DB ma user shodhe, password check kare.
3. Sacho hoy to `accessToken` (JSON ma) + `refreshToken` (httpOnly cookie) aape.
4. Aagal APIs mate header: `Authorization: Bearer <accessToken>`.

### Password bhuli gayo
1. “Forgot password?” → email lakhe.
2. Email ORLA ma **nathi** → error: `This email is not registered with ORLA`.
3. Email **che** → 6-digit OTP email ma.
4. OTP sacho → navo password form.
5. Password save → badha devices logout → farithi login.

---

## 2. Files — kon shu lakhe?

Folder: `server/src/modules/auth/`

| File | Beginner meaning | Tame ahiya shu lakho |
|------|------------------|----------------------|
| `auth.routes.js` | URL list | `router.post('/login', …)` |
| `auth.validation.js` | Body rules (Zod) | `z.object({ email, password })` |
| `auth.controller.js` | HTTP layer | `req` → service → `sendResponse` / cookie |
| `auth.service.js` | Business logic | DB, bcrypt, OTP, sessions |
| `auth.cookie.js` | Cookie set/clear | refreshToken cookie options |
| `token.service.js` | Token helpers | JWT + random refresh + hash |
| `session.model.js` | Mongo schema | Session rows |
| `../../utils/Otp.js` | OTP helpers | `generateOtp`, `hashOtp` |

Email OTP mate bijja modules:
- `newsletter/email-template.render.js` → `renderEmail(...)` HTML banave
- `newsletter/newsletter.service.js` → `deliverEmail([...], content)` SMTP thi mokle

Mount: `v1.routes.js` ma `router.use('/auth', authRoutes)`  
Full URL base: `/api/v1/auth/...`

---

## 3. Kevi rite navi API “lakhi” (pattern)

Address module jevu — 4 step:

### Step A — Validation (`auth.validation.js`)

```javascript
export const forgotPasswordSchema = z
  .object({
    email: z.string().trim().email().max(254)
  })
  .strict()
```

- `.strict()` = body ma extra field allow nathi.
- Email galat → Zod error → frontend ne `Validation failed`.

### Step B — Service function (`auth.service.js`)

```javascript
export const requestPasswordReset = async ({ email }) => {
  // 1) DB check
  // 2) OTP banavo + save
  // 3) email moklo
  // 4) return { email }
}
```

- Service **`req` / `res` nathi** — only data.
- Error mate `throw new ApiError(statusCode, 'message')`.

### Step C — Controller (`auth.controller.js`)

```javascript
export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await requestPasswordReset(req.validated.body)
  sendResponse(req, res, 200, 'OTP sent to your email', result)
})
```

- `req.validated.body` = Zod pachi clean data (middleware `validate` set kare).
- `asyncHandler` = async error catch → error middleware.
- `sendResponse` = success JSON shape project-wide.

### Step D — Route (`auth.routes.js`)

```javascript
router.post(
  '/forgot-password',
  authLimiter,
  validate(forgotPasswordSchema),
  forgotPassword
)
```

Order important:
1. `authLimiter` — spam / brute force slow
2. `validate(schema)` — body check
3. controller

---

## 4. Full process (har flow)

### 4.1 Email + password login

1. `POST /api/v1/auth/login` body `{ email, password }`
2. `authLimiter` + `loginSchema`
3. Controller `login` → `loginUser(...)`
4. Service: user find → status → password compare → session + tokens
5. Controller: refresh cookie set, body ma `accessToken` + `user`

### 4.2 Google login

1. `POST /api/v1/auth/google` `{ credential }` (Google ID token)
2. `verifyGoogleToken` → profile
3. `googleId` thi user; na male to create (email pehla hoy to 409)
4. Same tokens + cookie

### 4.3 Refresh

1. `POST /api/v1/auth/refresh` — cookie + frontend Origin
2. Juni session rotate → navi access + refresh
3. Be tabs race: 30s grace

### 4.4 Logout

1. Cookie hoy to session revoke
2. Cookie clear
3. Cookie na hoy to pan 200 (safe)

### 4.5 Forgot → OTP → reset

1. `POST /forgot-password` `{ email }` → OTP email
2. `POST /verify-reset-otp` `{ email, otp }` → UI next step
3. `POST /reset-password` `{ email, otp, password, confirmPassword }` → password update + sessions kill

---

## 5. Flow diagram

```mermaid
sequenceDiagram
  participant Browser
  participant Route as auth.routes
  participant Ctrl as auth.controller
  participant Svc as auth.service
  participant DB as MongoDB
  participant Mail as deliverEmail

  Browser->>Route: POST /auth/login
  Route->>Ctrl: validate + login()
  Ctrl->>Svc: loginUser(email, password)
  Svc->>DB: find user + create Session
  Svc-->>Ctrl: accessToken, refreshToken, user
  Ctrl-->>Browser: JSON + Set-Cookie refreshToken

  Browser->>Route: POST /auth/forgot-password
  Route->>Ctrl: forgotPassword()
  Ctrl->>Svc: requestPasswordReset(email)
  Svc->>DB: save OTP hash
  Svc->>Mail: renderEmail + send
  Svc-->>Browser: OTP sent

  Browser->>Route: POST /auth/verify-reset-otp
  Svc-->>Browser: verified

  Browser->>Route: POST /auth/reset-password
  Svc->>DB: new password + clear OTP + revoke sessions
  Svc-->>Browser: Password updated
```

---

## 6. API list (kevi rite call)

Base: `http://localhost:5000/api/v1/auth`  
Header (login pachi): `Authorization: Bearer <accessToken>`  
Cookie: browser automatic (same site / credentials)

| Method | URL | Body | Success idea |
|--------|-----|------|--------------|
| POST | `/login` | `{ "email", "password" }` | `data.accessToken`, `data.user` + cookie |
| POST | `/google` | `{ "credential" }` | same |
| POST | `/refresh` | — (cookie) | navo accessToken |
| POST | `/logout` | — | cookie clear |
| POST | `/forgot-password` | `{ "email" }` | OTP email |
| POST | `/verify-reset-otp` | `{ "email", "otp" }` | `{ verified: true }` |
| POST | `/reset-password` | `{ "email", "otp", "password", "confirmPassword" }` | password updated |

### Frontend use (customer app)

```javascript
// 1) OTP magvo
await Api.post('/auth/forgot-password', { email })

// 2) OTP check
await Api.post('/auth/verify-reset-otp', { email, otp })

// 3) Navo password
await Api.post('/auth/reset-password', {
  email,
  otp,
  password,
  confirmPassword
})
```

UI page: `/forgot-password` (Login par “Forgot password?” link).

### Postman / curl example

```bash
# Login
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"you@example.com\",\"password\":\"secret123\"}" \
  -c cookies.txt

# Forgot password
curl -X POST http://localhost:5000/api/v1/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"you@example.com\"}"
```

---

## 7. Code explanation — har function (beginner)

Niche: **shu input, shu output, line-by-line matlab, kevi rite call**.

---

### 7.1 Constants (`auth.service.js` top)

```javascript
const PASSWORD_SALT_ROUNDS = 12
const OTP_TTL_MS = 10 * 60 * 1000
const REFRESH_REUSE_GRACE_MS = 30_000
```

| Constant | Matlab |
|----------|--------|
| `PASSWORD_SALT_ROUNDS` | bcrypt ketli “hardness” — reset password hash mate |
| `OTP_TTL_MS` | OTP 10 minute valid (ms) |
| `REFRESH_REUSE_GRACE_MS` | Be tabs refresh race — 30 second soft window |

---

### 7.2 `createSession(userId)` — private helper

**Shu kare:** ek navi login session DB ma banave.

**Input:** `userId` (Mongo ObjectId)  
**Output:** `{ refreshToken, sessionId }`

```javascript
const createSession = async userId => {
  const refreshToken = generateRefreshToken() // lambo random string

  const session = await Session.create({
    user: userId,
    refreshTokenHash: hashRefreshToken(refreshToken), // DB ma hash only
    expiresAt: getRefreshTokenExpiry()
  })

  return { refreshToken, sessionId: session._id }
}
```

**Kem hash?** Raw refresh token DB leak thai jaye to pan attacker ne direct use hard.
**Kon call kare?** `completeLoginForUser`, `issueTokensForUser` — tame seedhu bahar thi nathi call karta (export nathi).

---

### 7.3 `formatUserForClient(user)` — private

**Shu kare:** password vagairu safe user object frontend mate.

**Output shape:**

```javascript
{ id, name, email, role, avatar }
```

`avatar` = `user.profileImage.url` hoy to te, nahi to `null`.

---

### 7.4 `issueTokensForUser(userId)` — private

**Shu kare:** user load → access JWT + navi session.

**Use:** refresh rotate / grace refresh — “aa user mate farithi tokens aapo”.

**Fail:** user missing / blocked → `401 User account is unavailable`.

---

### 7.5 `toLoginOrRefreshPayload(tokenBundle)` — private

**Shu kare:** response mathi `sessionId` kadhi nakhe (internal field client ne nathi joiye).

```javascript
// input ma sessionId hoy to pan output ma nathi
{ accessToken, refreshToken, user }
```

---

### 7.6 `isWithinReuseGrace(revokedAt)` + `tryGracePeriodRefresh(session)` — private

**Problem:** be browser tabs ek sathe `/refresh` kare — pehli tab juni cookie rotate kari nakhe, biji tab juni cookie mokle.

**Solution:** 30s andar biji tab ne pan navi tokens aapo.  
30s bahar → theft gani → **badha** sessions revoke → farithi login.

---

### 7.7 `revokeAllActiveSessionsForUser(userId)` — private

**Shu kare:** aa user ni badhi active sessions bandh (`revokedAt = now`).

**Use:**
- refresh token theft / reuse
- password reset success (badha devices logout)

---

### 7.8 `completeLoginForUser(user)` — private

**Shu kare:** login success pachi tokens pack.

```javascript
return {
  accessToken: generateAccessToken(user),
  refreshToken: session.refreshToken,
  user: formatUserForClient(user)
}
```

`loginUser` ane `googleLoginUser` aa helper use kare — duplicate code nathi.

---

### 7.9 `loginUser({ email, password })` — **export** (main login)

**Kevi rite call (controller):**

```javascript
await loginUser(req.validated.body)
// body pehla Zod: { email, password }
```

**Step by step:**

1. `User.findByEmail(email).select('+password')`  
   - password field default hide (`select: false`) — `+password` thi joiye.
2. User na male → `401 Invalid email or password`  
   (attacker ne “email exists?” na kahie — login mate).
3. `status !== 'active'` → `403`
4. `!user.password` (Google-only) → same `401` (generic)
5. `bcrypt.compare(password, user.password)` → galat to `401`
6. `completeLoginForUser(user)` → tokens

**Return:** `{ accessToken, refreshToken, user }`

---

### 7.10 `createGoogleUser(googleProfile)` — private

**Shu kare:** pehli var Google login → navo User.

- Email pehla password account hoy → `409` (auto-link nathi)
- Duplicate race (`11000`) → `googleId` thi farithi find

---

### 7.11 `googleLoginUser({ credential })` — **export**

1. `verifyGoogleToken(credential)` → `{ email, name, googleId }`
2. Find by `googleId` else `createGoogleUser`
3. Active check → `completeLoginForUser`

**Controller use:** same cookie pattern as email login.

---

### 7.12 `refreshUserSession(refreshToken)` — **export**

**Input:** cookie mathi raw refresh string (controller kadhe).

1. Hash → Session find
2. Already revoked → grace try / else logout everywhere
3. Expired → 401
4. Atomic claim (`findOneAndUpdate` revoke) — be request ek sathe na jite
5. Navi tokens → juni session par `replacedBy` link

**Return:** `{ accessToken, refreshToken, user }` (no sessionId)

---

### 7.13 `logoutUser(refreshToken)` — **export**

Hash thi active session find → `revokedAt` set.  
Cookie clear **controller** kare (`clearRefreshTokenCookie`).

---

### 7.14 Forgot-password helpers

#### `findPasswordResetUser(email)` — private

Same user load with:

```javascript
.select('+password +passwordResetOtp +passwordResetExpires')
```

| Case | Error |
|------|-------|
| Email DB ma nathi | `404 This email is not registered with ORLA` |
| Blocked | `403 Your account is not active` |
| Google-only (no password) | `400 ... has no password to reset` |

**Note:** Login ma “email exists” hide; forgot ma product requirement = clear error.

#### `assertValidResetOtp(user, otp)` — private

1. OTP request j nathi → `400 No password reset OTP was requested`
2. Time > expires → `400 OTP has expired...`
3. `hashOtp(otp) !== user.passwordResetOtp` → `400 Invalid OTP`

OTP DB ma **hash** — plain code email ma j.

---

### 7.15 `requestPasswordReset({ email })` — **export** (step 1)

**Kevi rite use:**

```javascript
// Controller
await requestPasswordReset(req.validated.body) // { email }
```

**Andar:**

```javascript
const otp = generateOtp()                    // "482913"
user.passwordResetOtp = hashOtp(otp)         // SHA-256 string
user.passwordResetExpires = new Date(Date.now() + OTP_TTL_MS)
await user.save({ validateModifiedOnly: true })

const content = renderEmail({
  subject: 'Your ORLA password reset code',
  heading: 'Reset your password',
  message: '...',
  code: otp,                                 // email ma big box
  footer: 'You received this because a password reset...'
})

await deliverEmail([user.email], { subject, ...content })
```

**Mail fail:** `result.failed` → `502 Could not send the OTP email...`  
**Mail env missing:** `deliverEmail` → `503 Email delivery is not configured`

**Return:** `{ email }`

**OTP utils (`utils/Otp.js`):**

```javascript
generateOtp()  // 6 digit string
hashOtp(otp)   // sha256 hex — DB mate
```

---

### 7.16 `verifyPasswordResetOtp({ email, otp })` — **export** (step 2)

Frontend “OTP sacho?” check — password form pehla.

```javascript
assertValidResetOtp(user, otp)
return { email: user.email, verified: true }
```

Password ahiya **nathi** badlato — only check.

---

### 7.17 `resetPasswordWithOtp({ email, otp, password })` — **export** (step 3)

```javascript
assertValidResetOtp(user, otp)
user.password = await bcrypt.hash(password, PASSWORD_SALT_ROUNDS)
user.passwordResetOtp = null
user.passwordResetExpires = null
await user.save({ validateModifiedOnly: true })
await revokeAllActiveSessionsForUser(user._id)
return { email: user.email }
```

`confirmPassword` Zod validation ma already match — service ne only `password` joiye.

Pachi user ne **farithi login** karvu pade (sessions dead).

---

## 8. Controller functions — kevi rite lakha / use

Pattern hamesha:

```javascript
export const someName = asyncHandler(async (req, res) => {
  const result = await someService(req.validated.body)
  sendResponse(req, res, 200, 'Message', result)
})
```

### Login / Google — cookie alag

```javascript
export const login = asyncHandler(async (req, res) => {
  const { refreshToken, ...result } = await loginUser(req.validated.body)

  setNoStoreCache(res)                    // browser/CDN token cache na kare
  setRefreshTokenCookie(res, refreshToken)
  sendResponse(req, res, 200, 'Login successful', result)
  // result = { accessToken, user } — refreshToken body ma nathi
})
```

`const { refreshToken, ...result }` = destructuring:
- `refreshToken` cookie mate
- baaki JSON mate

### Refresh — cookie mathi padho

```javascript
const refreshToken = req.cookies?.[refreshTokenCookieName]
if (!refreshToken) throw new ApiError(401, 'Refresh token is required')
```

### Forgot / verify / reset — simple

```javascript
export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await requestPasswordReset(req.validated.body)
  sendResponse(req, res, 200, 'OTP sent to your email', result)
})
```

Koi cookie nathi — public flow.

---

## 9. Cookie helpers (`auth.cookie.js`)

```javascript
setRefreshTokenCookie(res, refreshToken)
clearRefreshTokenCookie(res)
```

Options (important):
- `httpOnly: true` — JS thi `document.cookie` thi nathi vadhai
- `path: '/api/v1/auth'` — only auth routes ne cookie jai
- `sameSite` / `secure` — `.env` (`COOKIE_SAME_SITE`, production)

Name: `refreshToken` — **rename nathi** (frontend + docs depend).

---

## 10. Token helpers (`token.service.js`)

| Function | Shu |
|----------|-----|
| `generateAccessToken(user)` | JWT — `sub` = user id, `role` payload |
| `generateRefreshToken()` | 64 random bytes → hex |
| `hashRefreshToken(raw)` | SHA-256 — Session DB mate |
| `getRefreshTokenExpiry()` | aaje + `REFRESH_TOKEN_EXPIRES_DAYS` |

Beginner tip: **access** API auth mate; **refresh** only `/auth/refresh` + logout.

---

## 11. Database

### Session (`session.model.js`)

| Field | Matlab |
|-------|--------|
| `user` | Koni login |
| `refreshTokenHash` | hash (raw nathi) |
| `expiresAt` | TTL — expire pachi Mongo delete |
| `revokedAt` | null = active; Date = bandh |
| `replacedBy` | rotate pachi navi session id |

### User (password reset fields) — `user.model.js`

| Field | Matlab |
|-------|--------|
| `passwordResetOtp` | OTP hash, `select: false` |
| `passwordResetExpires` | expiry Date, `select: false` |

Success / clear pachi be `null`.

---

## 12. Validation schemas — kevi rite “lakho”

```javascript
export const resetPasswordSchema = z
  .object({
    email: emailField,
    otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
    password: z.string().min(8).max(128),
    confirmPassword: z.string().min(1).max(128)
  })
  .strict()
  .refine(data => data.password === data.confirmPassword, {
    message: 'Password and confirm password do not match',
    path: ['confirmPassword']
  })
```

- `.regex(/^\d{6}$/)` = exactly 6 digits
- `.refine` = be password same
- Route: `validate(resetPasswordSchema)` → fail to controller sudhi nathi jatu

---

## 13. Important rules / edge cases

- Google-only: email login generic 401; forgot = clear Google message.
- Email+password account par Google auto-link **nathi** → 409.
- OTP 10 min; plain OTP email, hash DB.
- Reset / password change → badha sessions revoke.
- Mail `.env` (`MAIL_HOST`, `MAIL_PORT`, `MAIL_PASSWORD`, `MAIL_FROM_EMAIL`) joie OTP mate.
- Error **messages** ane cookie **name** badalshe to frontend tootey — carefully.

---

## 14. Common errors

| Message | Kem | Fix |
|---------|-----|-----|
| `Invalid email or password` | Galat login / Google-only | Sachu password / Google |
| `Your account is not active` | Blocked | Admin unblock |
| `Validation failed` | Body shape | Zod fields |
| `Refresh token is required` | Cookie nathi | Login |
| `Invalid refresh token` | Galat/missing session | Farithi login |
| `Refresh token reuse detected...` | Juni cookie grace bahar | Farithi login |
| `Request origin is not allowed` | Origin match nathi | `FRONTEND_URL` |
| `This email is not registered with ORLA` | Forgot — no user | Register / sachi email |
| `...no password to reset` | Google-only forgot | Google login |
| `No password reset OTP was requested` | Seedhu verify/reset | Pehla forgot |
| `OTP has expired...` | 10 min viti | Farithi OTP |
| `Invalid OTP` | Galat code | Email check |
| `Password and confirm password do not match` | Be alag | Same lakho |
| `Could not send the OTP email...` | SMTP fail | Mail config |
| `Email delivery is not configured` | MAIL_* missing | `.env` |
| `Too many login attempts...` | Rate limit | Wait |

---

## 15. Practice checklist (beginner)

1. Server chalu: `cd server && npm run dev`
2. Register user (`POST /users/register`)
3. Login → response ma `accessToken` jovo; cookie jar ma `refreshToken`
4. `Authorization: Bearer ...` sathe `GET /users/me`
5. Forgot-password → inbox ma OTP (mail env set hoy)
6. Verify OTP → reset password → junu access fail → farithi login
7. Code vagho: route → controller → `requestPasswordReset` line by line

---

## 16. Yaad rakhva jevi vaato

- **Route** URL jode; **controller** HTTP; **service** logic.
- Navi feature: validation → service → controller → route (address jevu).
- Auth exports: `loginUser`, `googleLoginUser`, `refreshUserSession`, `logoutUser`, `requestPasswordReset`, `verifyPasswordResetOtp`, `resetPasswordWithOtp`.
- Private helpers (`createSession`, `assertValidResetOtp`, …) seedhu route thi nathi — service andar j.
- Docs + API messages sync rakhva — beginner mate aa file j source of truth.
