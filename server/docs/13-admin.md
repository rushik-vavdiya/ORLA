# 13 — Admin module

## 1. Aa module shu kaam kare che?

Admin role vala user ne **ek dashboard API** aape che.
Aa API site par ketla users, sellers, products, reviews, categories che — ane orders ni **date range** ma summary, daily chart, ane status-wise count batave.
Aa module sirf **read / count** kare che; koi user block ke seller approve logic ahiya nathi (te bijja modules ma che).

## 2. Real life example

Priya ORLA par admin che. Te admin panel khol e che ane puchhe: “last 30 divas ma ketla orders aavya ane total kitni rupiya (paise ma)?”
Frontend `GET /api/v1/admin/dashboard` call kare.
Server Promise.all thi badha counts parallel lai ne, orders mate MongoDB aggregation kare.
Response ma `totals`, `daily[]`, ane `orderStatuses[]` aave — chart banava mate.

Jyare Priya custom range jovi che, `?startDate=2025-01-01&endDate=2025-01-31` mokle — be date ek sathe j jaruri.

## 3. Files list

| File | Job |
|------|-----|
| `admin.routes.js` | `GET /dashboard` — auth + admin role |
| `admin.controller.js` | Service call, standard JSON response |
| `admin.service.js` | Counts + order aggregation (`$facet`) |
| `admin.validation.js` | Zod: optional `startDate` / `endDate` (YYYY-MM-DD) |

## 4. Full process step by step

### Dashboard stats
1. Client `GET /api/v1/admin/dashboard` (+ optional query dates).
2. `authenticate` — valid access JWT.
3. `authorizeRoles('admin')` — role admin hovi joie.
4. Zod query validate: dates optional pan **dono ek sathe ke koi pan nahi**; `startDate <= endDate`.
5. `getAdminDashboardStats`:
   - Date range: dates na hoy to UTC today thi **pichhla 30 divas**; hoy to inclusive range.
   - `User`, `Seller`, `Product`, `Review`, `Category` → `countDocuments()`.
   - `Order` → match `createdAt` in range, then `$facet` with summary, daily, statuses pipelines.
6. Controller `200` + message + data object mokle.

## 5. Flow diagram

```mermaid
sequenceDiagram
  participant AdminUI
  participant Route as admin.routes
  participant Svc as admin.service
  participant DB as MongoDB

  AdminUI->>Route: GET /admin/dashboard?startDate&endDate
  Route->>Svc: getAdminDashboardStats(query)
  par Parallel counts
    Svc->>DB: countDocuments (users, sellers, ...)
  and Orders aggregate
    Svc->>DB: Order.aggregate $match $facet
  end
  Svc-->>AdminUI: dateRange, totals, daily, orderStatuses
```

## 6. API list

| Method | URL | Kon use kari shake | Shu kare che | Body / Query | Response example |
|--------|-----|--------------------|--------------|--------------|------------------|
| GET | `/api/v1/admin/dashboard` | Admin (Bearer token) | Site counts + order analytics | Query optional: `startDate`, `endDate` (`YYYY-MM-DD`, **both or neither**) | `{ success, data: { dateRange, totals, daily, orderStatuses } }` |

**totals** fields (orders part): `totalOrders`, `totalOrderValuePaise`, `averageOrderValuePaise` — sag bija counts sathe merge thay.

**daily** row: `{ date, orderCount, orderValuePaise }`.

**orderStatuses** row: `{ status, orderCount, orderValuePaise }`.

## 7. Code explanation

### Date range

```javascript
const getDateRange = (startDate, endDate) => {
  let end = endDate ? parseUtcDateOnly(endDate) : new Date()
  end.setUTCHours(0, 0, 0, 0)
  let start = startDate ? parseUtcDateOnly(startDate) : new Date(end.getTime() - 29 * DAY_IN_MILLISECONDS)
  return { start, end }
}
```

- Sag dates **UTC midnight** par treat thay — timezone confusion ghati.
- `dayAfterEnd` = end + 1 day → Mongo `$lt` thi end day inclusive.

### `$facet` — ek query, tri report

```javascript
Order.aggregate([
  { $match: { createdAt: { $gte: start, $lt: dayAfterEnd } } },
  { $facet: { summary: orderSummaryStages, daily: ordersByDayStages, statuses: ordersByStatusStages } }
])
```

- `$facet` ek j matched order set par summary, daily, ane status breakdown ek sathe kare.

## 8. Database model

Aa module **koi pan navu schema** banavtu nathi. Te bija modules na models read kare:

| Model | Shu count / aggregate |
|-------|----------------------|
| User | `totalUsers` |
| Seller | `totalSellers` |
| Product | `totalProducts` |
| Review | `totalReviews` |
| Category | `totalCategories` |
| Order | Orders in range + `totalPaise` sums |

## 9. Important rules / edge cases

- Admin j access — customer/seller token par `403`.
- Date query: ek date aapi bija vagar → validation fail.
- Paise = smallest currency unit (₹1 = 100 paise); frontend display mate divide kari shake.
- Orders na hoy to summary zeros (`EMPTY_ORDER_SUMMARY`).
- Aggregation **UTC** calendar day use kare (`timezone: 'UTC'` in `$dateToString`).

## 10. Common errors and their meaning

| Error message | Kem aave che | Kevi rite fix |
|---------------|--------------|---------------|
| `Unauthorized` / no token | Bearer missing / invalid JWT | Login, token moklo |
| `Forbidden` | Role admin nathi | Admin account thi login |
| `Validation failed` | Date format galat ke ek j date | `YYYY-MM-DD` be sathe ke omit |
| `Provide both startDate and endDate, or omit both` | Only one query date | Be moklo ke kaik pan nahi |
| `startDate must be on or before endDate` | Range ulati | Dates swap / fix |

## 11. Yaad rakhva jevi vaato

- Admin module = **dashboard stats** — approve/block bijja routes par che.
- Money fields **paise** ma che — API schema change nathi kartu.
- Default window = **30 days** UTC.
- `Promise.all` counts fast kare — beginner ne aggregation `$facet` shikhva mate saru example.