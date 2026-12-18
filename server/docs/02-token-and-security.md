# 02 — Token ane Security

## 1. Aa module shu kaam kare che?

Aa "module" ek folder nathi — aa security no **shared layer** che.
JWT access token, refresh cookie, auth middleware, role checks, rate limit, Helmet, ane CORS ahiya samjhavama aave che.
Badha protected routes aa rules par depend kare che.

## 2. Real life example

Sita login kare che.
Server ene ek **accessToken** (ID card jevu, 1 hour) ane ek **refreshToken** cookie (ghar ni chavi, kai divas) aape che.
Har API call par Sita `Authorization: Bearer <accessToken>` mokle che.
`authenticate` middleware token verify kare, user active che ke nahi check kare, pachi `req.auth` set kare.
Admin page mate `authorizeRoles("admin")` — customer aave to 403.
Jyare accessToken expire thay, browser chupchap `/auth/refresh` kare ane navi ID card made.

## 3. Files list

| File | Job |
|------|-----|
| `modules/auth/token.service.js` | Access JWT sign, refresh random bytes, hash, expiry |
| `modules/auth/auth.cookie.js` | Cookie name `refreshToken`, httpOnly / sameSite / path |
| `modules/auth/session.model.js` | DB ma session store |
| `middlewares/auth.middleware.js` | `authenticate`, `authorizeRoles` |
| `middlewares/seller.middleware.js` | Approved seller j aagadi |
| `middlewares/delivery.middleware.js` | Approved delivery partner j aagadi |
| `middlewares/requireFrontendOrigin.middleware.js` | Refresh/logout par Origin check |
| `config/security.js` | Helmet, CORS, `apiLimiter`, `authLimiter` |
| `config/env.js` | JWT secrets, cookie settings validate |
| `middlewares/error.middleware.js` | Standard error JSON |
| `middlewares/validate.middleware.js` | Zod validation |

## 4. Full process step by step

### Access token (JWT)
1. Login successful pachi `generateAccessToken(user)` call thay.
2. Payload ma `role` che; `sub` = user id.
3. Sign: HS256, issuer `markethub-api`, audience `markethub-client`.
4. Expiry: `JWT_ACCESS_EXPIRES_IN` (default `1h`).
5. Client darek protected request par Bearer header ma mokle.

### Refresh token + cookie
1. Random 64 bytes hex string banavay.
2. SHA-256 hash Session collection ma save thay.
3. Raw token cookie ma: name `refreshToken`, `httpOnly: true`, path `/api/v1/auth`.
4. `sameSite` = `COOKIE_SAME_SITE` (default `lax`).
5. `secure` true hoy production ma, athva sameSite `none` hoy tyare.
6. Max age = `REFRESH_TOKEN_EXPIRES_DAYS` days.

### authenticate middleware
1. Header `Authorization: Bearer ...` joie.
2. JWT verify (signature, issuer, audience, expiry).
3. DB mathi user load — role + status.
4. Status `active` na hoy to 401.
5. `req.auth = { userId, role }` set.

### Role middleware
1. `authorizeRoles("admin")` — role list ma hoy to aagadi.
2. `requireApprovedSeller` — role seller + Seller.approvalStatus approved.
3. `requireApprovedDelivery` — role delivery + partner approved.

### Global security (app.js)
1. Helmet — security HTTP headers.
2. CORS — only `FRONTEND_URL` origin, credentials true.
3. `apiLimiter` — badha routes (health skip).
4. `authLimiter` — login / google / refresh / forgot-password / verify-reset-otp / reset-password par stricter (failed attempts).

## 5. Flow diagram

```text
Client request
    |
    v
[Helmet] -> [CORS] -> [apiLimiter] -> [compress] -> [cache clear on write]
    |
    v
Route: authenticate? -> authorizeRoles / requireApprovedSeller?
    |
    v
validate (Zod) -> controller -> service -> MongoDB
    |
    v
sendResponse  OR  errorMiddleware (success:false JSON)
```

## 6. API list (security-related)

| Method | URL | Kon | Shu | Body/Query | Response |
|--------|-----|-----|-----|------------|----------|
| POST | `/api/v1/auth/refresh` | Cookie + frontend Origin | Navo accessToken | cookie | accessToken + user |
| POST | `/api/v1/auth/logout` | frontend Origin | Session clear | cookie optional | Logout successful |
| * | koi pan protected route | Bearer token | Auth check | Authorization header | 401 jo token galat |

Baki APIs bijja module docs ma.

## 7. Code explanation

### Access token banavu

```javascript
export const generateAccessToken = (user) => {
  const payload = { role: user.role };
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    subject: user._id.toString(),
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    issuer: "markethub-api",
    audience: "markethub-client",
    algorithm: "HS256",
  });
};
```

- `payload.role` — token ma role che, pan middleware DB mathi pan role farithi lade (fresh status).
- `subject` = user id (`decoded.sub`).
- Issuer/audience fix — bijjo app no token accept nathi thato.

### authenticate

```javascript
const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, { ... });
const user = await User.findById(decoded.sub).select("role status");
if (!user || user.status !== "active") {
  throw new ApiError(401, "Account is unavailable");
}
req.auth = { userId: user._id.toString(), role: user.role };
```

- Verify pachi DB check — blocked user purano token thi nathi aavi shakto.
- `req.auth` pachi controllers use kare (`req.auth.userId`).

## 8. Database model

Token pota ane schema nathi — Session model `01-auth.md` ma che.
User fields security mate important:

| Field | Meaning |
|-------|---------|
| `role` | `customer` / `seller` / `admin` / `delivery` |
| `status` | `active` / `blocked` |
| `password` | bcrypt hash, `select: false` |
| `googleId` | Google account id (optional) |

## 9. Important rules / edge cases

- Cookie name `refreshToken` — rename nathi karvu.
- JWT issuer/audience strings badalshe to badha clients break.
- CORS credentials true — frontend ne `credentials: 'include'` joie.
- Rate limit messages frontend show kari shake — text same rakhvu.
- Socket.IO pan same JWT secret/issuer/audience use kare (`config/socket.js`).

## 10. Common errors and their meaning

| Error message | Kem aave che | Fix |
|---------------|--------------|-----|
| `Authentication required` | Bearer header nathi | Login kari token moklo |
| `Authentication token is missing` | `Bearer ` pachi khali | Token string moklo |
| `Invalid or expired authentication token` | JWT expire / galat signature | `/auth/refresh` athva farithi login |
| `Account is unavailable` | User delete/blocked | Admin / support |
| `You do not have permission` | Role match nathi | Sacho role valo account |
| `Seller access required` | Role seller nathi | Seller account |
| `Your seller account is not approved...` | Seller pending/suspended | Admin approve |
| `Too many login attempts. Try again later.` | authLimiter | Thodu wait |
| `Too many requests. Please try again later.` | apiLimiter | Thodu wait |
| `Request origin is not allowed` | Galat Origin | FRONTEND_URL thi call |

## 11. Yaad rakhva jevi vaato

- Access = Bearer JWT; Refresh = httpOnly cookie.
- Middleware pehla auth, pachi role, pachi validate, pachi controller.
- Helmet + CORS + rate limit app start par laguyela che.
- Error shape hamesha: `{ success: false, statusCode, message, requestId }`.
- Secret values docs / git ma **kabhi nahi** — only `.env` variable names.
