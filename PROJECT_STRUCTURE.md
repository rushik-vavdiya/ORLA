# ORLA — Folder structure

```
ORLA/
├── client/     Three React apps + the code they share
└── server/     Express + MongoDB API
```

## Run it

Inside `client/`:

| Command           | What it does                                       |
| ----------------- | -------------------------------------------------- |
| `npm run dev`     | Starts all three apps                              |
| `npm run build`   | Builds into `dist/`, `dist/seller/`, `dist/admin/`  |
| `npm run preview` | Serves the built files                             |

Open one address for everything:

| URL                              | App      | Dev port (internal) |
| -------------------------------- | -------- | ------------------- |
| `http://localhost:5173/`         | customer | 5173                |
| `http://localhost:5173/seller`   | seller   | 5174                |
| `http://localhost:5173/admin`    | admin    | 5175                |

Always use port 5173. The login is shared because all apps have the same address,
and the server only accepts requests from that address (`FRONTEND_URL`).

## Client: `client/`

```
client/
├── apps/
│   ├── customer/            Store: home, products, cart, checkout, login, info pages
│   │   ├── index.html
│   │   ├── vite.config.js
│   │   └── src/             main.jsx, App.jsx (URLs), pages/, components/,
│   │                        layouts/, routes/, utils/
│   ├── seller/              Seller dashboard (same layout of folders)
│   └── admin/               Admin dashboard (same layout of folders)
│
├── shared/                  Used by more than one app. Import as '@shared/...'
│   ├── api/                 Server requests (client.js = axios setup)
│   ├── redux/               store.js, slices/, thunks/
│   ├── components/common/   Small shared pieces
│   ├── components/panel/    Seller + admin table, pagination, sidebar, header
│   ├── layouts/             PanelLayout
│   ├── assets/images/       ALL images
│   ├── styles/index.css     Theme colours and global styles
│   ├── utils/               Helper functions
│   └── startApp.jsx         Startup code every app runs
│
├── scripts/                 dev.js and build.js (run the three apps)
├── vite.shared.js           Settings used by all three apps
└── package.json             One install for everything
```

## Rules

1. Used by **one** app → put it in `apps/<app>/src/`.
2. Used by **two or more** apps → put it in `shared/`.
3. An app never imports from another app.
4. `shared/` never imports from an app.

## Where do I put a new file?

| I am adding...      | Put it in                                  | Example                |
| ------------------- | ------------------------------------------ | ---------------------- |
| A customer screen   | `apps/customer/src/pages/` + `App.jsx`      | `pages/info/Careers.jsx` |
| A seller screen     | `apps/seller/src/pages/` + `routes/SellerRoutes.jsx` | `Coupons.jsx` |
| An admin screen     | `apps/admin/src/pages/` + `routes/AdminRoutes.jsx`   | `Orders.jsx`  |
| A piece of one app  | `apps/<app>/src/components/`               | `CouponCard.jsx`       |
| A shared piece      | `shared/components/common/`                | `Modal.jsx`            |
| A server request    | `shared/api/`                              | `coupon.api.js`        |
| Redux state         | `shared/redux/slices/` (add to store.js)   | `coupon.slice.js`      |
| A Redux action      | `shared/redux/thunks/`                     | `coupon.thunk.js`      |
| An image            | `shared/assets/images/`                    | `summer-banner.webp`   |

A link from one app to another (for example seller → `/login`) reloads the page,
and the right app opens. This is handled by `LeaveApp`; write links as usual.

## Hosting

Serve `client/dist` with these fallbacks, and forward `/api` to the server:

| Request            | File to serve       |
| ------------------ | ------------------- |
| `/seller`, `/seller/*` | `/seller/index.html` |
| `/admin`, `/admin/*`   | `/admin/index.html`  |
| everything else    | `/index.html`         |

`/sellers/...` (public store pages) belongs to the customer app.

## Server: `server/src`

```
src/
├── server.js           Starts the server
├── app.js              Express setup
├── routes/             v1.routes.js joins every module's routes
├── config/             Database, env, logger, security, Cloudinary, Google
├── middlewares/        Auth, errors, uploads, validation
├── utils/              ApiError, ApiResponse, asyncHandler...
└── modules/            One folder per feature
    └── <name>/
        ├── <name>.routes.js       URLs
        ├── <name>.validation.js   Input rules
        ├── <name>.controller.js   Reads request, sends response
        ├── <name>.service.js      Business logic
        └── <name>.model.js        Database schema
```

A new server feature = a new folder in `modules/`, then add its routes in `routes/v1.routes.js`.
