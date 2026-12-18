# 04 — Seller module

## 1. Aa module shu kaam kare che?

Customer store kholi shake (apply), admin approve/reject/suspend kare.
Approved seller ne workspace, dashboard, followers, logo/profile image male.
Customer stores ne follow/unfollow kari shake.
Seller products/orders bijja modules ma che — aa module store profile + approval focus kare.

## 2. Real life example

Kiran customer che ane boutique store kholvu mane che.
Te `POST /sellers/apply` thi storeName, storeSlug, address mokle — status `pending`.
Admin approve kare → User.role `seller` thai jay, approvalStatus `approved`.
Pachi Kiran `/sellers/workspace` ane `/sellers/dashboard` joi shake.
Customer Rita te store ne follow kare — followers list ma aave.

## 3. Files list

| File | Job |
|------|-----|
| `seller.routes.js` | Apply, follow, admin, workspace, dashboard, images |
| `seller.controller.js` | req → service → response |
| `seller.service.js` | Apply, approval transaction, follow, dashboard aggregations |
| `seller.model.js` | Seller schema (store, approval, logo, followers) |
| `seller.validation.js` | Zod for apply / reject / queries |
| `middlewares/seller.middleware.js` | `requireApprovedSeller` → `req.seller` |

## 4. Full process step by step

### Apply
1. User authenticated, role must be `customer`, status `active`.
2. Already seller profile (pending/approved/suspended) → 409 (except rejected).
3. Rejected applicant farithi apply kari shake — fields update, status `pending`, `resubmittedAt` set.
4. Navi application → Seller create, `approvalStatus: pending`.

### Approve (admin)
1. Seller must be `pending`.
2. Transaction: Seller → `approved` + User role `customer` → `seller`.
3. Owner unavailable / not customer → 409, transaction roll back.

### Reject / Suspend
1. Reject: pending → rejected + reason + reviewedAt.
2. Suspend: approved → suspended.

### Follow
1. Only `approved` store follow thai shake.
2. `$addToSet` / `$pull` on `followers` array.

### Dashboard
1. Product stats (active, draft, low stock ≤5, out of stock).
2. Order stats for aa seller ni line items.
3. Insights: daily sales (~91 days), status counts, top products, rating, followers.
4. Aggregation pipelines — numbers badalva risky; logic intentionally stable.

## 5. Flow diagram

```text
Customer --apply--> Seller(pending)
Admin --approve--> Seller(approved) + User.role=seller
Seller --workspace/dashboard--> requireApprovedSeller
Customer --follow--> Seller.followers
```

```mermaid
flowchart TD
  A[POST /sellers/apply] --> B{Already seller?}
  B -->|rejected| C[Update + pending again]
  B -->|none| D[Create pending]
  B -->|other| E[409]
  F[PATCH approve] --> G[Transaction: Seller + User.role]
```

## 6. API list

| Method | URL | Kon | Shu | Body/Query | Response |
|--------|-----|-----|-----|------------|----------|
| POST | `/api/v1/sellers/apply` | customer | Apply | storeName, storeSlug, ... | 201 seller |
| GET | `/api/v1/sellers/me` | signed-in | Own seller profile | — | { seller } |
| GET | `/api/v1/sellers/following` | signed-in | Followed stores | — | { stores } |
| POST | `/api/v1/sellers/:sellerId/follow` | signed-in | Follow | — | { seller } |
| DELETE | `/api/v1/sellers/:sellerId/follow` | signed-in | Unfollow | — | { seller } |
| GET | `/api/v1/sellers/workspace` | approved seller | Workspace gate | — | seller summary |
| GET | `/api/v1/sellers/dashboard` | approved seller | Stats/charts | — | stats, orders, insights |
| GET | `/api/v1/sellers/followers` | approved seller | Follower list | page, limit, search | followers + pagination |
| PATCH | `/api/v1/sellers/logo` | approved seller | Logo upload | multipart `logo` | { logo } |
| PATCH | `/api/v1/sellers/profile-image` | approved seller | Profile image | multipart `profileImage` | { profileImage } |
| GET | `/api/v1/sellers/admin` | admin | List | page, search, approvalStatus | sellers + pagination |
| GET | `/api/v1/sellers/admin/pending` | admin | Pending list | — | sellers |
| GET | `/api/v1/sellers/admin/dashboard` | admin | Counts | — | totalSellers, ... |
| GET | `/api/v1/sellers/admin/:sellerId` | admin | One application | — | { seller, productCount } |
| PATCH | `/api/v1/sellers/admin/:sellerId/approve` | admin | Approve | — | { seller } |
| PATCH | `/api/v1/sellers/admin/:sellerId/reject` | admin | Reject | `{ reason }` | { seller } |
| PATCH | `/api/v1/sellers/admin/:sellerId/suspend` | admin | Suspend | — | { seller } |

## 7. Code explanation

### applyForSeller (eligibility)

```javascript
if (user.role !== "customer") {
  throw new ApiError(403, "User is not eligible to apply for seller");
}
```

- Seller/admin/delivery already role hoy to apply nathi.

### approveSeller (transaction)

```javascript
approvedSeller = await Seller.findOneAndUpdate(
  { _id: sellerId, approvalStatus: "pending" },
  { $set: { approvalStatus: "approved", reviewedAt: new Date(), rejectionReason: "" } },
  { new: true, session }
);
// then User role customer -> seller in same session
```

- Be updates ek sathe — ek fail thay to biji pan undo.

## 8. Database model

| Field | Meaning |
|-------|---------|
| `user` | Owner User id (unique) |
| `storeName` / `storeSlug` | Display name / URL slug (unique) |
| `sellerType` | individual / boutique / brand |
| `storeAddress` | Nested address |
| `description` | Store bio |
| `approvalStatus` | pending / approved / rejected / suspended |
| `rejectionReason` / `reviewedAt` / `resubmittedAt` | Admin review meta |
| `logo` / `profileImage` | Cloudinary url + publicId |
| `followers` | User ids (select:false) |

## 9. Important rules / edge cases

- Ek user = ek Seller profile.
- Rejected → resubmit allow; approved/pending duplicate → 409.
- Approve only when User still `active` + role `customer`.
- Low stock dashboard threshold = **5** (product aggregation).
- Insights lookback = **91** days.
- Route order: `/admin/:sellerId` last — so `pending`/`dashboard` conflict na thay.

## 10. Common errors

| Message | Kem | Fix |
|---------|-----|-----|
| `User is not eligible to apply for seller` | Role customer nathi | Customer account |
| `User already has a seller profile` | Already applied | Wait / use existing |
| `Seller application does not exist or is not pending` | Already decided | Refresh list |
| `Seller owner is unavailable or cannot be promoted` | User blocked / not customer | Fix user first |
| `Approved store not found` | Follow on non-approved | Only approved |
| `Your seller account is not approved or is suspended` | Middleware | Admin approve |
| `Please give a reason for rejecting` / min 10 chars | Reject body | Longer reason |

## 11. Yaad rakhva jevi vaato

- Apply ≠ instantly seller — admin approve joie.
- Approve transaction User.role badle che.
- Dashboard aggregations risky — simplify comments only.
- `requireApprovedSeller` badha seller workspace routes par.
- Followers field default select false — special queries use `+followers`.
