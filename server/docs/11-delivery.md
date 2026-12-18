# 11 — Delivery module

## 1. Aa module shu kaam kare che?

Delivery partner apply/approve (admin).
Same-city (city + state + country) jobs open thay jyare order ready.
Partner available jobs joi, accept kare, pachi order scan routes thi status vadhare.
Workspace partner mate summary aape.

## 2. Real life example

Raju delivery mate apply kare — city Surat.
Admin approve → User.role `delivery`.
Seller order process kare → assignment open Surat area room ma.
Raju accept kare → barcode scan → shipped → out for delivery → delivered.
Socket `live:update` area partners ne refresh batave.

## 3. Files list

| File | Job |
|------|-----|
| `delivery.routes.js` | Apply, workspace, assignments, admin |
| `delivery.controller.js` | Handlers |
| `delivery.service.js` | Partner CRUD/approval/stats |
| `delivery.model.js` | DeliveryPartner schema |
| `delivery.validation.js` | Zod |
| `assignment.service.js` | Jobs: open, list, accept, sync |
| `assignment.model.js` | DeliveryAssignment schema |
| `middlewares/delivery.middleware.js` | `requireApprovedDelivery` |
| Order delivery routes | Scan/advance in `order` module |

## 4. Full process step by step

### Apply / approve
1. Authenticated user apply (similar to seller).
2. Admin approve → role delivery + approved.
3. Reject/suspend admin routes.

### Assignment
1. Order ready (`processing`/`shipped` style rules in service) → `openDeliveryJob`.
2. Place normalize: trim/lower (`cleanPlace`) — socket rooms sathe match.
3. Partners same cityNorm/stateNorm/countryNorm jobs joi shake.
4. Accept: race-safe update; only one acceptor.
5. Status sync order sathe (`syncJobStatus`).

### Scan (order module)
1. `needAcceptedJob` + `partnerInArea`.
2. PATCH shipped / out-for-delivery / delivered.

**RISK:** area matching + accept races — comment-only.

## 5. Flow diagram

```text
Order ready → openDeliveryJob → area room notify
Partner accept → assignment.acceptedBy
Scan order → advanceOrderByDelivery → syncJobStatus → announceOrder
```

## 6. API list

| Method | URL | Kon | Shu | Body | Response |
|--------|-----|-----|-----|------|----------|
| POST | `/api/v1/delivery/apply` | Signed-in | Apply | profile/address fields | partner |
| GET | `/api/v1/delivery/me` | Signed-in | Own profile | — | partner |
| GET | `/api/v1/delivery/workspace` | Approved delivery | Workspace | — | summary |
| GET | `/api/v1/delivery/assignments/available` | Delivery | Open jobs | — | jobs |
| GET | `/api/v1/delivery/assignments/mine` | Delivery | My jobs | status? | jobs |
| GET | `/api/v1/delivery/assignments/:id` | Delivery | One job | — | job |
| POST | `/api/v1/delivery/assignments/:id/accept` | Delivery | Accept | — | job |
| GET | `/api/v1/delivery/admin` | Admin | Partners list | query | list |
| GET | `/api/v1/delivery/admin/stats` | Admin | Stats | — | stats |
| PATCH | `/api/v1/delivery/admin/:id/approve\|reject\|suspend` | Admin | Review | reason on reject | partner |
| GET | `/api/v1/delivery/admin/:id` | Admin | Detail | — | partner |
| (orders) | `/api/v1/orders/delivery/...` | Delivery | Scan/advance | — | see 09-order |

## 7. Code explanation

```javascript
export const areaRoom = (city, state, country) =>
  `area:${cleanPlace(city)}|${cleanPlace(state)}|${cleanPlace(country)}`
```

- Socket ane assignment ek j normalize use kare — mismatch na thay.

## 8. Database model

### DeliveryPartner
| Field | Meaning |
|-------|---------|
| `user` | Account |
| `city` / address fields | Coverage area |
| `approvalStatus` | pending/approved/... |

### DeliveryAssignment
| Field | Meaning |
|-------|---------|
| `order` | Linked order |
| `cityNorm` / `stateNorm` / `countryNorm` | Match keys |
| `status` / `acceptedBy` | Job state |
| items snapshot | What to deliver |

## 9. Important rules / edge cases

- Same city+state+country match — only city nathi.
- Accept race: be partners ek sathe → ek j wins.
- Scan without accept → fail.
- Cancel order → job cancel sync.

## 10. Common errors

| Message | Kem | Fix |
|---------|-----|-----|
| Delivery access required | Wrong role | Delivery account |
| Not approved / suspended | Admin | Wait approval |
| Job already accepted | Race | Other jobs |
| Area mismatch | Partner city galat | Profile city |

## 11. Yaad rakhva jevi vaato

- Delivery profile ≠ scan routes — scan `orders` module ma.
- `cleanPlace` shared idea with socket.
- Assignment service = matching brain.
- Live updates area room + rider user room.
- Approve partner + User.role change (service ma).
