# Hooks for Orla (copy-paste, nothing here is applied for you)

Orla is not modified by the CRM project. To connect it, do these steps in Orla's `server/` by hand.

1. Install the SDK: `npm i ../../crm/packages/orla-crm-sdk` (adjust the path to where the CRM lives).
2. Copy `crm.service.js` and `orla.mapping.js` into `server/src/modules/crm/`.
3. Add the two variables from `ORLA_ENV.md` to `server/.env`.
4. Add the lines below. Every call is fire-and-forget: it returns immediately and cannot throw, so none of them needs `await` or `try/catch`, and none can slow down or break the original request.

Import line used in each file (path shown from the file named):

```js
import { crmSyncUser /* , ... */ } from "../crm/crm.service.js";
```

## 1. Orders: one line covers every status change

`modules/order/order.live.js`. Orla already calls `announceOrder(order)` after it saves an order on create, customer cancel, seller cancel, seller confirm/process and every delivery step. Hook it once, at the top of the function body, before the `try`:

```js
import { crmSyncOrder } from "../crm/crm.service.js";

export const announceOrder = async order => {
  crmSyncOrder(order)            // <-- add this line
  try {
```

Result in the CRM: the order appears with its items, the contact's lifetime value and lifecycle update, repeat buyers show up in RFM, cancelled and returned orders are subtracted, and an abandoned cart that ends in this order counts as recovered.

## 2. Users: after email verification (and optionally login)

`modules/auth/auth.controller.js`, in `verifyEmail` (the user is only a real customer once verified):

```js
import { crmSyncUser } from "../crm/crm.service.js";

export const verifyEmail = asyncHandler(async (req, res) => {
  const result = await authService.verifyEmail(body(req), req);
  crmSyncUser(result.user)       // <-- add this line (result.user comes from issueTokens)
  sendLogin(req, res, "Email verified. Welcome!", result);
});
```

Optional, in `login`: `crmTrackLogin(result.user)` records a login event on the timeline and feeds the "no activity" automations.
If `result.user` is a sanitised object without `_id`/`email`, load the user first: `crmSyncUser(await User.findOne({ email: body(req).email }))`.

## 3. Cart

`modules/cart/cart.controller.js`. The controllers already hold the priced cart in `cart`. Add one line before each `return sendResponse(...)` in `addToCartController`, `updateCartItemController`, `removeCartItemController` and `clearCartController`:

```js
import { crmSyncCart } from "../crm/crm.service.js";

  crmSyncCart(req.auth.userId, cart)   // <-- add this line
  return sendResponse(req, res, 200, "Item added to cart", cart);
```

The CRM marks a cart abandoned after the workspace's window (default 60 minutes) and then fires the "cart abandoned" automation. Set `CRM_CART_URL` in `.env` to the page that restores the cart (it is included in the abandoned-cart email).

## 4. Newsletter

`modules/newsletter/newsletter.controller.js`:

```js
import { crmNewsletter } from "../crm/crm.service.js";

export const createNewsletterSignupController = asyncHandler(async (req, res) => {
  const signup = await createNewsletterSignup(req.validated.body.email)
  crmNewsletter(signup.email)    // <-- add this line
  return sendResponse(req, res, 201, 'Newsletter signup received', signup)
})
```

## 5. Contact form

`modules/contact/contact.controller.js`:

```js
import { crmContactForm } from "../crm/crm.service.js";

export const createContactController = asyncHandler(async (req, res) => {
  const contact = await createContact(req.validated.body)
  crmContactForm(contact)        // <-- add this line
  return sendResponse(req, res, 201, 'Your message was sent successfully', contact)
})
```

It opens a ticket in the CRM with SLA timers; replies from the CRM are emailed with `[#number]` in the subject.

## 6. Shutdown and health (optional)

```js
import { crmFlush, crmStats } from "./modules/crm/crm.service.js";
// in your SIGTERM handler, before process.exit:   await crmFlush(5000)
// in /health:   crm: crmStats()   // { state: "closed" | "open" | "half-open" | "disabled", queued, sent, retried, dropped }
```

## 7. Import the history you already have

Run `backfill-orla.js` once (see the header of that file). Live hooks and the backfill use the same mapping and idempotent keys, so running both is safe and re-running the backfill never duplicates anything.

## What is and is not sent

Sent: name, email, phone, order lines and totals, cart lines, newsletter email, contact-form message.
Never sent: passwords, refresh tokens, OTP codes, addresses, payment details, Cloudinary ids.
Orla's customers are **not** marked as marketing-consented, except newsletter signups (an explicit opt-in).
