# 15 — Socket.IO realtime (live updates) — DETAIL GUIDE

Aa file Socket.IO **kem banayu**, **kem chale**, ane **frontend kevi rite use kare** — badhu step by step, REAL code sathe.

---

## 1. Aa module shu kaam kare che?

Normal API = client request mokle, server jawab aape, connection bandh.
**Socket.IO** = connection **khuli rahe**. Server pote message push kari shake.

ORLA ma ae mate use thay ke:
- Order create / cancel / seller status / delivery scan pachi
- Customer, seller, admin, delivery partner ni screen **auto refresh** thai
- Page F5 na dabavu pade

Package: `socket.io` (server) + frontend par `socket.io-client`.
Event name hamesha: **`live:update`**
Payload hamesha: `{ orderId, orderNumber, status }`

---

## 2. Real life example

1. Customer Meena order place kare → REST `POST /orders` success.
2. Server `announceOrder(order)` call kare.
3. Meena browser socket room `user:meenaId` ma che → `live:update` male.
4. Meena ni orders page `useLive` thi list farithi load kare.
5. Seller pan `user:sellerUserId` ma che → seller dashboard pan refresh.
6. Admin `admins` room ma → admin overview pan update.
7. Delivery partner same city area room ma → navo job joi shake.

---

## 3. Files list

### Server
| File | Job |
|------|-----|
| `src/server.js` | HTTP listen pachi `startSocketServer(httpServer)` |
| `src/config/socket.js` | Socket.IO banavu, JWT check, rooms join, `sendLive` |
| `src/modules/order/order.live.js` | Order pachi kon-kon ne message (announce) |
| `order.service.js` | create/cancel/seller/delivery pachi `announceOrder` |
| `delivery/assignment.service.js` | Job accept pachi `announceOrderById` |

### Frontend (samajva mate — `client/` folder)
| File | Job |
|------|-----|
| `client/shared/utils/socket.js` | Socket create, login/logout sync |
| `client/shared/hooks/useLive.js` | Page par `live:update` suni ne data reload |
| `client/vite.shared.js` | Dev proxy `/socket.io` → backend |

---

## 4. Full process step by step (SERVER — kevi rite BANAVYU)

### Step A: Server start — Socket HTTP sathe jode

`server.js` ma Express pehla listen thay. Tyare male `httpServer`.
Ae j server par Socket.IO attach thay — **alag port nathi**.

```javascript
// src/server.js
const httpServer = app.listen(env.PORT, () => {
  logger.info(`Server running on port ${env.PORT}`);
});

// Same port, same process — live websocket yahin
startSocketServer(httpServer);
```

**Yaad:** HTTP API `/api/v1/...` ane Socket `/socket.io/...` ek j `PORT` par.

---

### Step B: Socket.IO server object banavu

```javascript
// src/config/socket.js
import { Server } from "socket.io";

let io = null; // global — sendLive aa use kare

export const startSocketServer = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      // Only frontend origin (FRONTEND_URL) — cookies/credentials allow
      origin: [new URL(env.FRONTEND_URL).origin],
      credentials: true,
    },
  });

  // ... auth + connection niche
};
```

---

### Step C: Connect thay pehla JWT check (middleware)

Browser connect kare tyare `auth.token` ma **access JWT** mokle (login pachi male te).
Server REST jevi j rules thi verify kare.

```javascript
io.use(async (socket, next) => {
  try {
    // handshake.auth.token = frontend e mokelyu JWT
    socket.user = await getUserFromToken(socket.handshake.auth.token);
    next(); // OK — connection aagad
  } catch {
    next(new Error("Not signed in")); // browser connect_error joi
  }
});
```

Token verify:

```javascript
const getUserFromToken = async (token) => {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
    algorithms: ["HS256"],
    issuer: "markethub-api",
    audience: "markethub-client",
  });

  const user = await User.findById(decoded.sub).select("role status");

  if (!user || user.status !== "active") {
    throw new Error("Account is unavailable");
  }

  return user;
};
```

**Matlab:** Guest (login nathi) socket nathi jodi shakto. Blocked user pan nathi.

---

### Step D: Connect pachi ROOMS ma join

Room = group chat jevu. Server `io.to(room).emit(...)` kari ne group ne message mokle.

```javascript
io.on("connection", async (socket) => {
  await joinRoomsForUser(socket, socket.user);
});
```

```javascript
const joinRoomsForUser = async (socket, user) => {
  // 1) Badha logged-in users — potani personal room
  socket.join(`user:${user._id}`);

  // 2) Admin — badha admins ek room
  if (user.role === "admin") {
    socket.join("admins");
  }

  // 3) Delivery — only approved + full city/state/country
  if (user.role !== "delivery") return;

  const partner = await DeliveryPartner.findOne({
    user: user._id,
    approvalStatus: "approved",
  }).lean();

  if (!partner) return;

  const area = getPartnerArea(partner);
  if (cleanPlace(area.city) && cleanPlace(area.state) && cleanPlace(area.country)) {
    socket.join(areaRoom(area.city, area.state, area.country));
    // Example room name: "area:surat|gujarat|india"
  }
};
```

Area name normalize:

```javascript
const cleanPlace = (value) =>
  String(value || "").trim().toLowerCase().replace(/\s+/g, " ");

export const areaRoom = (city, state, country) =>
  `area:${cleanPlace(city)}|${cleanPlace(state)}|${cleanPlace(country)}`;
```

Delivery assignment pan same normalize use kare — **match thatu rahe**.

---

### Step E: Server message mokle — `sendLive`

```javascript
export const sendLive = (room, data) => {
  if (io) {
    io.to(room).emit("live:update", data);
  }
};
```

- `room` = `"user:..."`, `"admins"`, `"area:..."`
- Event = **`live:update`** (frontend aa j name suni)
- `io` null = server start pehla / test — silent skip

---

### Step F: Order pachi kon ne khabar — `announceOrder`

Order DB ma save thay **pachi** aa call thay.

```javascript
// order.live.js
export const announceOrder = async (order) => {
  try {
    const message = {
      orderId: String(order._id),
      orderNumber: order.orderNumber,
      status: order.orderStatus, // field name: status
    };

    // Customer
    const customerId = order.user?._id || order.user;
    if (customerId) sendLive(`user:${customerId}`, message);

    // All admins
    sendLive("admins", message);

    // Each seller owner (User id, Seller id nathi)
    const sellerIds = [
      ...new Set((order.items || []).map((item) => String(item.seller))),
    ];
    const sellers = await Seller.find({ _id: { $in: sellerIds } })
      .select("user")
      .lean();
    for (const seller of sellers) {
      if (seller.user) sendLive(`user:${seller.user}`, message);
    }

    // Delivery job area + accepted rider
    const job = await DeliveryAssignment.findOne({ order: order._id })
      .select("cityNorm stateNorm countryNorm acceptedBy")
      .lean();

    if (!job) return;

    if (job.cityNorm && job.stateNorm && job.countryNorm) {
      sendLive(
        areaRoom(job.cityNorm, job.stateNorm, job.countryNorm),
        message
      );
    }

    if (job.acceptedBy) {
      const partner = await DeliveryPartner.findById(job.acceptedBy)
        .select("user")
        .lean();
      if (partner?.user) sendLive(`user:${partner.user}`, message);
    }
  } catch (error) {
    // IMPORTANT: live fail → order request fail NA thai
    logger.error({ err: error }, "Live update failed");
  }
};
```

**Kyare call thay?**

| Action | Call |
|--------|------|
| Order create | `announceOrder(createdOrder)` |
| Customer cancel | `announceOrder(cancelledOrder)` |
| Seller confirm/process/cancel | `announceOrder(...)` |
| Delivery shipped / out / delivered | `announceOrder(...)` |
| Partner job accept | `announceOrderById(orderId)` |

```javascript
export const announceOrderById = async (orderId) => {
  const order = await Order.findById(orderId).lean();
  if (order) await announceOrder(order);
};
```

---

## 4b. Full process (FRONTEND — kevi rite USE thay)

### Step 1: Socket banavu + token mokvu

```javascript
// client/shared/utils/socket.js (summary)
import { io } from "socket.io-client";

socketInstance = io(serverUrl, {
  autoConnect: false, // pehla connect nathi — login pachi
  // Darek (re)connect par FRESH access token
  auth: (sendToken) => sendToken({ token: getAccessToken() }),
});
```

`serverUrl` = `VITE_API_URL` no origin (example `http://localhost:5000`).

### Step 2: Login/logout sathe connect/disconnect

```javascript
// keepSocketInStepWithLogin(store)
// User login → socket.disconnect(); socket.connect();
// User logout → socket.disconnect();
```

Navo user = navi rooms (server farithi join kare).

### Step 3: Page par live listen — `useLive`

```javascript
// Koi pan page je live data batave
import { useLive } from "../../shared/hooks/useLive.js";

useLive(() => {
  // Server e live:update moklyu → aa function chale
  dispatch(getMyOrdersThunk({ page, limit }));
});
```

Hook andar:

```javascript
socket.on("live:update", onUpdate);

// Debounce 400ms — ghana messages ek sathe aave to ek j reload
const onUpdate = () => {
  clearTimeout(timer);
  timer = setTimeout(() => latestReload.current(), 400);
};

// Reconnect pachi pan reload — vachche miss thayelu data aave
socket.io.on("reconnect", onUpdate);
```

**Important:** Frontend payload field-by-field parse nathi kartu — bas “kai badlayu” → **API farithi fetch**.
Ae safe che: UI hamesha REST response shape use kare.

### Step 4: Dev proxy (Vite)

Browser `localhost:5173` thi socket call kare to Vite `/socket.io` ne backend par mokle (`vite.shared.js`).

---

## 5. Flow diagram

```text
┌─────────────┐     JWT in auth.token      ┌──────────────────┐
│  Browser    │ ─────────────────────────► │  socket.js       │
│  (React)    │                            │  verify + rooms  │
└──────┬──────┘                            └────────┬─────────┘
       │ listen: live:update                        │
       │                                            │
       │              ┌─────────────────────────────┘
       │              │ later: order saved
       │              v
       │     ┌─────────────────┐
       │     │ order.live.js   │
       │     │ announceOrder   │
       │     └────────┬────────┘
       │              │ sendLive(room, {orderId,orderNumber,status})
       │              v
       │     io.to(room).emit("live:update", ...)
       │              │
       ◄──────────────┘
       useLive → reload REST data
```

```mermaid
sequenceDiagram
  participant FE as Frontend
  participant IO as config/socket.js
  participant API as order.service
  participant Live as order.live.js

  FE->>IO: connect + auth.token JWT
  IO->>IO: join user:/admins/area:
  Note over FE,API: User places or updates order (REST)
  FE->>API: POST/PATCH /api/v1/orders/...
  API->>API: save MongoDB
  API->>Live: announceOrder(order)
  Live->>IO: sendLive(rooms)
  IO->>FE: emit live:update
  FE->>FE: useLive → fetch orders again
```

---

## 6. API / contract list

### Socket contract (REST nathi)

| Direction | Name | Data | Notes |
|-----------|------|------|-------|
| Server → Client | `live:update` | `{ orderId: string, orderNumber, status }` | **Rename na karo** |
| Client → Server | (ORLA ma koi custom event nathi) | — | Server-driven only |
| Handshake | `auth.token` | Access JWT string | Same as Bearer token |

### Rooms

| Room | Kon join | Kyare message |
|------|----------|---------------|
| `user:{userId}` | Te user | Potana order / seller store / rider |
| `admins` | role admin | Koi pan announced order |
| `area:{city}|{state}|{country}` | Approved delivery in that area | Job open / status in area |

### Related HTTP

Order APIs = `09-order.md`. Socket = side effect after save.

---

## 7. Code explanation (line by line style)

### A) Emit — shu thatu?

```javascript
io.to("user:674abc").emit("live:update", {
  orderId: "674...",
  orderNumber: "MH-...",
  status: "processing",
});
```

- `to(room)` = only ae room na sockets
- `emit(name, data)` = event name + JSON
- Browser: `socket.on("live:update", handler)`

### B) Kyare NEW live event add karvu? (teaching)

1. Backend: `sendLive(room, { ... })` — **navo event name mat add karo** jo frontend `live:update` j suni; payload vadharo to frontend ignore kari shake (reload only).
2. Jo navo event joie: frontend `socket.on("your:event")` pan lakhavu padshe.
3. Prefer: same `live:update` + page `useLive` thi REST reload.

### C) Manual test (mental checklist)

1. Login customer → DevTools Network → WS `/socket.io` connected.
2. Bijji tab seller login.
3. Customer order create.
4. Seller tab auto refresh (useLive page hoy to).
5. Token delete / logout → socket disconnect.

---

## 8. Database model

Socket pota koi collection nathi.

| Read | Kyare |
|------|-------|
| `User` | Connect: role + status |
| `DeliveryPartner` | Area room join + rider user id |
| `Seller` | Seller id → owner `user` id |
| `DeliveryAssignment` | Area norms + `acceptedBy` |
| `Order` | `announceOrderById` |

---

## 9. Important rules / edge cases

1. **JWT expire** → reconnect fail → frontend refresh token / login.
2. Delivery **approve pachi** reconnect joie — nahitar area room miss.
3. City/state/country incomplete → area room join nathi.
4. `announceOrder` error → **log only**; order already success.
5. CORS only `FRONTEND_URL` origin.
6. Event `live:update` + room prefixes (`user:`, `admins`, `area:`) **stable**.
7. Payload ma `status` = order no `orderStatus` (name alag — confuse thata nathi).

---

## 10. Common errors and their meaning

| Symptom | Kem | Fix |
|---------|-----|-----|
| `Not signed in` / connect_error | Token nathi / galat / expire | Login, access token refresh |
| Connected pan update nathi | Page `useLive` nathi | Hook add karo |
| Seller ne nathi male | Seller.user room nathi | Seller approved + user id link |
| Delivery area silent | Norm mismatch / not approved | City state country set + reconnect |
| REST OK, live nathi | `startSocketServer` miss / announce miss | `server.js` + order.live call check |
| Account unavailable | User blocked | Admin unblock |

---

## 11. Yaad rakhva jevi vaato

- Socket = **notification layer**; source of truth hamesha **REST + MongoDB**.
- Banavu: `server.js` → `startSocketServer` → JWT → rooms → `sendLive`.
- Use (UI): login connect → `useLive(() => fetch...)` → `live:update` suno.
- Rooms: personal `user:`, `admins`, delivery `area:`.
- Order pachi `announceOrder` — fail safe (order tootey nahi).
- Detail order flow: `09-order.md`. Security JWT: `02-token-and-security.md`. Delivery area: `11-delivery.md`.

---

### Quick “shu karvu” cheat sheet

| Tamne shu joie | Shu karo |
|----------------|----------|
| Page live banavi | `useLive(() => loadData())` |
| Navo order action pachi ping | Save pachi `announceOrder(order)` |
| Area partners ne khabar | Assignment par cityNorm set + `areaRoom` |
| Debug rooms | Login role check; delivery approve + full address |
| Event rename | **Nathi** — frontend break |
