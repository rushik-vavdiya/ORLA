# 01 — Auth module

## 1. Aa module shu kaam kare che?

Aa module user ne website par **login** ane **logout** karava madad kare che.
Email + password thi login, Google thi login, ane access token **refresh** thatu kaam ahiya che.
Signup (navo account) `users` module ma che — `POST /api/v1/users/register`.

**Forgot / reset password** pan ahiya che:
1. Email moklo → ORLA DB ma register che ke nathi check.
2. Register hoy to 6-digit **OTP** email (nodemailer / `deliverEmail` + `renderEmail`).
3. OTP verify → navo password set → badha sessions revoke.

## 2. Real life example

Ramesh website par aave che ane email + password lakhe che.
Server pehla database ma email shodhe che.
Password sacho hoy to server ek short **accessToken** (JWT) ane ek long **refreshToken** banave che.
Access token browser ne API call mate aape che.
Refresh token httpOnly **cookie** ma save thay che — JavaScript thi seedhu nathi vadhai shaktu.
Jyare access token expire thay, frontend `/auth/refresh` call kare che ane navo access token made che.

Biju: Ramesh password bhuli gayo.
`/forgot-password` par email lakhe → server check kare ke email ORLA ma register che.
Na hoy to error; hoy to OTP email mokle.
OTP sacho hoy to navo password set kari shake, pachi farithi login.

## 3. Files list

| File | Job |
|------|-----|
| `auth.routes.js` | URLs: login, google, refresh, logout, forgot/verify/reset password |
| `auth.controller.js` | Request vaghe, service call kare, cookie set/clear kare, response mokle |
| `auth.service.js` | Business logic: password check, Google, session rotate, OTP reset |
| `auth.validation.js` | Zod schemas — body ma shu allow che |
| `auth.cookie.js` | Refresh cookie name ane options (httpOnly, path, sameSite) |
| `token.service.js` | JWT access token, random refresh token, SHA-256 hash, expiry |
| `session.model.js` | MongoDB Session schema — refresh token hash store thay |

OTP email layout: `newsletter/email-template.render.js` (`renderEmail`) + `newsletter.service.js` (`deliverEmail`).

## 4. Full process step by step

### Email + password login
1. Client `POST /api/v1/auth/login` mokle `{ email, password }` sathe.
2. `authLimiter` check kare — ghana failed attempts pachi block.
3. Zod validate kare — email/password shape sacho hoy.
4. Service user ne email thi shodhe (password field select `+password`).
5. User na male / password galat / Google-only account → `401 Invalid email or password`.
6. Status `active` na hoy → `403 Your account is not active`.
7. bcrypt password compare kare.
8. Navi Session banave, access + refresh token aape.
9. Controller refreshToken cookie ma mukhe, body ma `accessToken` + `user` mokle.

### Google login
1. Client Google thi male lo ID token (`credential`) mokle.
2. `verifyGoogleToken` Google sathe verify kare.
3. `googleId` thi user shodhe; na male to navo user create (email pehla thi hoy to 409).
4. Pachi same — session + tokens + cookie.

### Refresh
1. Browser cookie ma `refreshToken` mokle (`path=/api/v1/auth`).
2. Origin frontend sathe match thay (`requireFrontendOrigin`).
3. Server hash banavi Session shodhe.
4. Token rotate thay — juni session revoke, navi session.
5. Be tabs ek sathe refresh kare to 30 second grace window — theft gani ne badha devices logout na thai jay.

### Logout
1. Cookie hoy to te session revoke thay.
2. Cookie clear thay.
3. Cookie na hoy to pan `200 Logout successful` (idempotent).

### Forgot password — OTP send
1. Client `POST /api/v1/auth/forgot-password` `{ email }`.
2. `authLimiter` + Zod email check.
3. Service `User.findByEmail` — na male → `404 This email is not registered with ORLA`.
4. Status active na hoy → `403`; Google-only (password nathi) → `400`.
5. 6-digit OTP banave (`crypto.randomInt`), SHA-256 hash User par save (`passwordResetOtp` + `passwordResetExpires`, 10 min).
6. `renderEmail` thi branded HTML (heading + code box + footer) → `deliverEmail([email], …)`.
7. SMTP fail → `502 Could not send the OTP email…`.
8. Success → `{ email }`.

### Verify OTP
1. Client `POST /api/v1/auth/verify-reset-otp` `{ email, otp }` (otp = 6 digits).
2. Same user checks; stored hash + expiry check.
3. Galat OTP → `400 Invalid OTP`; expire → `400 OTP has expired…`.
4. Match → `{ email, verified: true }` — password form UI mate.

### Reset password
1. Client `POST /api/v1/auth/reset-password` `{ email, otp, password, confirmPassword }`.
2. Zod: password min 8; confirm match.
3. OTP farithi verify; navo password bcrypt hash (salt 12).
4. `passwordResetOtp` / `passwordResetExpires` clear.
5. Badha active sessions revoke — farithi login joie.
6. Success → `{ email }`.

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
  Svc->>DB: find user + save OTP hash
  Svc->>Mail: renderEmail + send OTP
  Svc-->>Ctrl: { email }
  Ctrl-->>Browser: OTP sent

  Browser->>Route: POST /auth/verify-reset-otp
  Route->>Svc: verify OTP
  Svc-->>Browser: verified

  Browser->>Route: POST /auth/reset-password
  Route->>Svc: resetPasswordWithOtp
  Svc->>DB: new password hash + clear OTP + revoke sessions
  Svc-->>Browser: Password updated
```

## 6. API list

| Method | URL | Kon use kari shake | Shu kare che | Body / Query | Response example |
|--------|-----|--------------------|--------------|--------------|------------------|
| POST | `/api/v1/auth/login` | Public | Email/password login | `{ email, password }` | `{ success, data: { accessToken, user } }` + cookie |
| POST | `/api/v1/auth/google` | Public | Google login / auto-register | `{ credential }` | Same as login |
| POST | `/api/v1/auth/refresh` | Browser with cookie + frontend Origin | Navo accessToken | Cookie `refreshToken` | `{ accessToken, user }` + new cookie |
| POST | `/api/v1/auth/logout` | Browser with frontend Origin | Session bandh | Cookie optional | `{ message: "Logout successful" }` |
| POST | `/api/v1/auth/forgot-password` | Public | Email check + OTP send | `{ email }` | `{ email }` + “OTP sent…” |
| POST | `/api/v1/auth/verify-reset-otp` | Public | OTP match check | `{ email, otp }` | `{ email, verified: true }` |
| POST | `/api/v1/auth/reset-password` | Public | Navo password set | `{ email, otp, password, confirmPassword }` | `{ email }` |

**Note:** Signup `POST /api/v1/users/register` — `03-user-and-address.md` ma.  
Logged-in password change (`PATCH /users/me/password`) pan users module ma — aa forgot flow alag che.

**Frontend:** login par “Forgot password?” → `/forgot-password` (email → OTP → new password).

## 7. Code explanation

### `loginUser` — password check

```javascript
const user = await User.findByEmail(email).select("+password");
if (!user) {
  throw new ApiError(401, "Invalid email or password");
}
const passwordMatches = await bcrypt.compare(password, user.password);
if (!passwordMatches) {
  throw new ApiError(401, "Invalid email or password");
}
return completeLoginForUser(user);
```

- Pehli line: email thi user shodhe, password field pan lade.
- User na male to same error — attacker ne khabar na pade ke email exists ke nathi (login mate).
- Forgot-password flow ma **alag** — unregistered email ne clear `404` aape (product requirement).
- `bcrypt.compare` hash sathe password check kare.
- Match thay to tokens issue thay.

### Controller cookie set

```javascript
const { refreshToken, ...result } = await loginUser(req.validated.body);
setRefreshTokenCookie(res, refreshToken);
sendResponse(req, res, 200, "Login successful", result);
```

- Service `{ accessToken, refreshToken, user }` aape che.
- Controller `refreshToken` alag kadhi httpOnly cookie ma mukhe.
- JSON body ma only `accessToken` + `user` jai (`result`).

### `requestPasswordReset` — OTP

```javascript
user.passwordResetOtp = hashOtp(otp);
user.passwordResetExpires = new Date(Date.now() + OTP_TTL_MS);
await user.save({ validateModifiedOnly: true });

const content = renderEmail({
  subject,
  heading: "Reset your password",
  message: "...",
  code: otp,
  footer: "You received this because a password reset was requested...",
});
await deliverEmail([user.email], { subject, ...content });
```

- OTP DB ma **hash** thi store — plain OTP nathi.
- Email layout newsletter templates jevo (`renderEmail` + optional `code` box).

## 8. Database model (Session)

| Field | Meaning |
|-------|---------|
| `user` | Koni session che (User ObjectId) |
| `refreshTokenHash` | Refresh token no SHA-256 hash (raw token DB ma nathi) |
| `expiresAt` | Aa session ketla divas sudhi valid |
| `revokedAt` | Logout / rotate pachi time; null = active |
| `replacedBy` | Rotate pachi navi Session id (grace refresh mate) |
| `createdAt` / `updatedAt` | timestamps |

Password-reset fields User model par che (`03-user-and-address.md`): `passwordResetOtp`, `passwordResetExpires` (`select: false`).

## 9. Important rules / edge cases

- Google account par password nathi — email login same generic 401 aape; forgot-password → clear Google-only error.
- Email pehla thi password account hoy ane Google thi aviye → `409` — auto-link nathi.
- Refresh cookie path only `/api/v1/auth` — bijji APIs ne cookie automatically nathi jati.
- Reuse grace: 30 seconds. Pachi reuse = badha sessions revoke + login farithi.
- Access token Bearer header ma jai; refresh cookie ma.
- OTP **10 minutes** valid; use / success pachi fields clear.
- Reset pachi **badha** devices logout (sessions revoke) — logged-in `changePassword` jevu.
- Mail env missing → `503 Email delivery is not configured` (`deliverEmail`).

## 10. Common errors and their meaning

| Error message | Kem aave che | Kevi rite fix |
|---------------|--------------|---------------|
| `Invalid email or password` | Galat email/password ke Google-only account | Sacho password / Google thi login |
| `Your account is not active` | User `blocked` che | Admin unblock kare |
| `Validation failed` | Body ma email/password/otp missing/galat | Zod fields sacha moklo |
| `Refresh token is required` | Cookie nathi | Pehla login karo |
| `Invalid refresh token` | Cookie galat / session delete | Farithi login |
| `Refresh token reuse detected...` | Juni cookie reuse (grace bahar) | Farithi login |
| `Request origin is not allowed` | Origin FRONTEND_URL sathe match nathi | Same frontend URL thi call |
| `Google login is not configured` | `GOOGLE_CLIENT_ID` missing | .env ma set karo |
| `Invalid Google token` | Credential galat/expire | Google button farithi try |
| `This email is not registered with ORLA` | Forgot — email DB ma nathi | Register / sachi email |
| `This account signs in with Google and has no password to reset` | Google-only forgot | Google thi login |
| `No password reset OTP was requested` | Verify/reset pehla forgot nathi | Pehla Send OTP |
| `OTP has expired. Please request a new one` | 10 min viti gayu | Farithi forgot-password |
| `Invalid OTP` | Galat code | Email ma sacho code |
| `Password and confirm password do not match` | Zod refine | Be password same |
| `Could not send the OTP email. Please try again` | SMTP fail | Mail env / SMTP check |
| `Email delivery is not configured` | MAIL_* missing | `.env` SMTP set |
| `Too many login attempts. Try again later.` | authLimiter | Thodu wait |

## 11. Yaad rakhva jevi vaato

- Auth = login / Google / refresh / logout / **forgot + verify OTP + reset**.
- Signup users module ma; logged-in password change pan users module ma.
- Access JWT short-lived; refresh cookie long-lived.
- Session DB ma hash store thay, raw token nathi.
- OTP pan hash store thay; email branded `renderEmail` layout use kare.
- Error messages ane cookie name **badalshu nahi** — frontend depend kare che.
