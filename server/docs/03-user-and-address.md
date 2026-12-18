# 03 — User ane Address

## 1. Aa module shu kaam kare che?

**User** module customer register kare, profile jove/badale, password badale, photo upload kare.
Admin users ne list/block/unblock kari shake.
**Address** module delivery address save kare (home/work), default address manage kare.
Order create thay tyare aa address use thay che.

## 2. Real life example

Meena navi customer che.
Te `POST /users/register` thi account banave — name, email, password.
Pachi login (`/auth/login`) kari ne `GET /users/me` thi profile jove.
Checkout pehla te `POST /addresses` thi ghar no address save kare ane `isDefault: true` mukhe.
Order time e default address select thay.

## 3. Files list

### User
| File | Job |
|------|-----|
| `user.routes.js` | register, me, password, photo, admin routes |
| `user.controller.js` | req → service → sendResponse |
| `user.service.js` | create, profile, password, block, list, photo |
| `user.model.js` | User mongoose schema |
| `user.validation.js` | Zod schemas |

### Address
| File | Job |
|------|-----|
| `address.routes.js` | CRUD under `/addresses` (auth required) |
| `address.controller.js` | thin handlers |
| `address.service.js` | create/update/delete + default logic |
| `address.model.js` | Address schema |
| `address.validation.js` | Zod schemas |

## 4. Full process step by step

### Register
1. Client `{ name, email, password }` mokle.
2. Zod check — password min 8 characters.
3. Email already hoy to `409 An account with this email already exists`.
4. bcrypt hash (12 rounds) → User create, role `customer`.
5. Response ma user (password delete kari ne) + 201.

### Profile / password / photo
1. Bearer token joie (`authenticate`).
2. Profile update: name + email; duplicate email → 409.
3. Password change (logged-in): current password check → navo hash → **badha sessions revoke** (farithi login).
4. Google-only account par password change → 400.
5. Password **bhuli gayo** (login vagar) → auth module forgot OTP flow — `01-auth.md` (`POST /auth/forgot-password` …).
5. Photo: multer `photo` field → Cloudinary `markethub/users` → juni photo delete.

### Admin block
1. Admin role joie.
2. Transaction: status `active` → `blocked` (admin user block nathi thato).
3. Block sathe badha Session revoke.
4. Pota ne block nathi kari shakatu.

### Address create
1. Max 10 addresses.
2. Pehli address athva `isDefault: true` → default.
3. Default set thay to biji addresses par `isDefault: false`.
4. Delete default → newest remaining address default banave.

## 5. Flow diagram

```text
POST /users/register
  -> validate -> createCustomer -> User.create -> 201 { user }

GET /addresses  (Bearer)
  -> authenticate -> getAddresses -> Address.find({ userId })
```

```mermaid
flowchart LR
  A[Client] --> B[user.routes / address.routes]
  B --> C[authenticate]
  C --> D[controller]
  D --> E[service]
  E --> F[(MongoDB User / Address)]
  E --> G[Cloudinary photo]
```

## 6. API list

| Method | URL | Kon | Shu | Body/Query | Response example |
|--------|-----|-----|-----|------------|------------------|
| POST | `/api/v1/users/register` | Public | Navo customer | `name, email, password` | `201 Account created... { user }` |
| GET | `/api/v1/users/me` | Any signed-in | Profile | — | `{ user }` |
| PATCH | `/api/v1/users/me` | Signed-in | Name/email | `name, email` | `{ user: { id, name, email, role, avatar } }` |
| PATCH | `/api/v1/users/me/password` | Signed-in | Password change | `currentPassword, newPassword, confirmPassword` | `Password changed successfully` |
| PATCH | `/api/v1/users/me/photo` | Signed-in | Photo upload | multipart `photo` | `{ user }` with avatar |
| DELETE | `/api/v1/users/me/photo` | Signed-in | Photo remove | — | `{ user }` |
| GET | `/api/v1/users/admin` | Admin | User list | `page, limit, search, role, status...` | `{ users, pagination }` |
| PATCH | `/api/v1/users/admin/:userId/block` | Admin | Block | — | `{ user }` |
| PATCH | `/api/v1/users/admin/:userId/unblock` | Admin | Unblock | — | `{ user }` |
| POST | `/api/v1/addresses` | Signed-in | Address add | address fields | created address |
| GET | `/api/v1/addresses` | Signed-in | Badha addresses | — | array |
| GET | `/api/v1/addresses/:addressId` | Owner | Ek address | — | address |
| PATCH | `/api/v1/addresses/:addressId` | Owner | Update | partial fields | address |
| DELETE | `/api/v1/addresses/:addressId` | Owner | Delete | — | deleted address |

## 7. Code explanation

### createCustomer

```javascript
const hashedPassword = await bcrypt.hash(password, PASSWORD_SALT_ROUNDS);
const user = await User.create({
  name,
  email: normalizedEmail,
  password: hashedPassword,
  role: "customer",
});
```

- Password plain text DB ma nathi jatu — bcrypt hash.
- Role hamesha `customer` (seller/delivery alag apply flow).

### Default address

```javascript
if (addressCount === 0 || addressData.isDefault === true) {
  isDefault = true;
}
```

- Pehli address auto-default.
- Update ma `isDefault` only `true` kari shakay — false thi bandh nathi thati (biji address default banavi ne).

## 8. Database model

### User
| Field | Meaning |
|-------|---------|
| `name` | Display name |
| `email` | Unique, lowercase |
| `password` | bcrypt hash (optional for Google) |
| `googleId` | Google subject id |
| `role` | customer / seller / admin / delivery |
| `profileImage.url` / `publicId` | Avatar |
| `status` | active / blocked |
| `passwordResetOtp` | SHA-256 OTP hash (`select: false`); forgot-password mate |
| `passwordResetExpires` | OTP expiry time (`select: false`); use / success pachi clear |

### Address
| Field | Meaning |
|-------|---------|
| `userId` | Owner |
| `label` | home / work / other |
| `fullName`, `phone` | Receiver |
| `addressLine1`, `addressLine2` | Street |
| `city`, `state`, `postalCode`, `country` | Location |
| `isDefault` | Checkout default |

## 9. Important rules / edge cases

- Password salt rounds = **12** — badalshe to hashing behaviour change.
- Block transaction: admin role users update nathi thata.
- Max **10** addresses.
- Update address: `isDefault: false` allow nathi (validation `z.literal(true)`).
- Bija user ni address id thi fetch → 404 (ownership check).

## 10. Common errors

| Message | Kem | Fix |
|---------|-----|-----|
| `An account with this email already exists` | Duplicate email | Biji email / login |
| `Validation failed` | Zod | Fields sacha |
| `Authentication required` | Token nathi | Login |
| `Current password is incorrect` | Galat current | Sacho password |
| `This account signs in with Google...` | Google-only | Google thi login |
| `You can save up to 10 addresses` | Limit | Juni delete |
| `Delivery address not found` | Galat id / biji user ni | Sachu id |
| `You cannot change your own account status` | Admin pote block | Bija user |

## 11. Yaad rakhva jevi vaato

- Signup = `/users/register`, login = `/auth/login`.
- Logged-in password change = `PATCH /users/me/password`; forgot = auth OTP routes (`01-auth.md`).
- Password change / reset pachi badha devices logout.
- Address ownership hamesha `userId` sathe check.
- Default address logic service ma — model ma unique index nathi.
- Response messages ane field names frontend mate stable rakhva.
