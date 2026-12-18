# 16 — Email, newsletter, and contact

## 1. Aa module shu kaam kare che?

Tri related kaam:

1. **Newsletter** — visitor email signup store; admin list joi shake; template thi bulk email mokli shake.
2. **Email templates** — admin HTML newsletter design save kare (heading, message, images, button); preview, test, send.
3. **Contact** — public form message DB ma save; admin email thi reply kare (quoted original message).

Badha **outgoing email** `nodemailer` thi `newsletter.service.js` na `deliverEmail` function thi jai — contact reply **ane** auth password-reset OTP pan.

## 2. Real life example

Asha website par newsletter signup kare → `POST /newsletter` → Mongo ma email row.
Admin template banave: subject “Winter sale”, photos Cloudinary thi upload, message lakhe.
`POST .../templates/preview` thi HTML joi; `.../test` thi khud ne email.
`POST .../templates/:id/send` — body ma `emails` na hoy to **badha subscribers** ne ek-ek kari ne mail (privacy — to field ma ek j address).

Biju: Karan contact form mokle “order late che”.
Admin inbox ma message joi `POST /contacts/:id/reply` thi subject + reply mokle.
Server visitor ne email mokle ane `repliedAt` set kare — dubara reply → `409`.

## 3. Files list

| File | Job |
|------|-----|
| **Newsletter signup** | |
| `newsletter.routes.js` | Public POST; admin GET; mounts `/templates` |
| `newsletter.controller.js` | Handlers |
| `newsletter.service.js` | Signup, `getSubscriberEmails`, **nodemailer `deliverEmail`** |
| `newsletter.model.js` | Email signup schema |
| `newsletter.validation.js` | Signup body Zod |
| **Email templates** | |
| `email-template.routes.js` | CRUD, preview, image upload, test, send |
| `email-template.service.js` | Template DB + send/test |
| `email-template.render.js` | Template → `{ html, text }`; optional `code` + custom `footer` |
| `email-template.model.js` | Template schema |
| `email-template.validation.js` | Zod + Cloudinary URL rule |
| **Contact** | |
| `contact.routes.js` | Public POST; admin GET / reply / count |
| `contact.controller.js` | Handlers |
| `contact.service.js` | Save, list, reply via `deliverEmail` |
| `contact.model.js` | Contact message schema |
| `contact.validation.js` | Form + reply Zod |

## 4. Full process step by step

### Newsletter signup (public)
1. `POST /api/v1/newsletter` body `{ email }`.
2. Zod: valid email, lowercase, max 254.
3. `Newsletter.create({ email })`.
4. Duplicate email (Mongo 11000) → global handler `409 A record with this value already exists`.

### Admin list signups
1. `GET /api/v1/newsletter` + admin token.
2. Newest first lean list.

### Template CRUD
1. `GET/POST /api/v1/newsletter/templates` — list / create.
2. `PUT/DELETE .../templates/:templateId` — update / delete.
3. Zod: name, subject, message required; up to 6 images; button text+url both or neither.
4. Image URLs must be our Cloudinary prefix.

### Template image upload
1. `POST .../templates/images` multipart field `image`.
2. `uploadToCloudinary` → `markethub/newsletter` folder.
3. Returns `{ url }` for template body.

### Preview
1. `POST .../templates/preview` — loose schema (partial draft OK).
2. Returns `{ html }` only — no email sent.

### Test send
1. `POST .../templates/:templateId/test`.
2. Logged-in admin user email par `[Test] {subject}` mokle.
3. `renderEmail(template)` → html + text.

### Broadcast send
1. `POST .../templates/:templateId/send` body optional `{ emails: string[] }`.
2. No emails → `getSubscriberEmails()` unique lowercase list.
3. `deliverEmail` loop per recipient; counts `{ total, sent, failed }`.
4. If `sent > 0`, template `lastSentAt` update (timestamps skip on that save).

### Contact form
1. `POST /api/v1/contacts` — name, email, optional whatsapp, `about` enum, message.
2. Save Contact document.

### Admin reply
1. `POST /api/v1/contacts/:contactId/reply` `{ subject, message }`.
2. If `repliedAt` set → `409`.
3. Plain text body with quoted original (`>` lines).
4. `deliverEmail([contact.email], { subject, text })` — no HTML required.
5. Success → `repliedAt = now`.

### Unanswered count
1. `GET /api/v1/contacts/unanswered-count` → `{ count }` where `repliedAt: null`.

### `deliverEmail` (nodemailer)
1. Check env: `MAIL_HOST`, `MAIL_PORT`, `MAIL_PASSWORD`, `MAIL_FROM_EMAIL`.
2. Missing → `503 Email delivery is not configured`.
3. `createTransport` — port 465 → `secure: true`.
4. `verify()` then per-address `sendMail`.
5. Partial fail → `failed` count++, log; caller sometimes checks `result.failed`.

### Auth password-reset OTP (uses same engine)
1. `auth.service` `requestPasswordReset` → `renderEmail({ subject, heading, message, code: otp, footer })`.
2. `deliverEmail([user.email], { subject, html, text })`.
3. Layout newsletter jevo (ORLA header, ivory bg, code box); footer password-reset mate custom — newsletter footer nathi.
4. Full API steps: `01-auth.md`.

## 5. Flow diagram

```mermaid
flowchart LR
  subgraph public [Public]
    NS[POST /newsletter]
    CF[POST /contacts]
  end
  subgraph admin [Admin]
    TL[GET signups / templates]
    TS[POST template send]
    CR[POST contact reply]
  end
  subgraph mail [newsletter.service deliverEmail]
    NM[nodemailer SMTP]
  end
  subgraph auth [Auth forgot password]
    FP[POST /auth/forgot-password]
  end
  NS --> DB[(MongoDB)]
  CF --> DB
  TS --> RENDER[renderEmail]
  RENDER --> NM
  CR --> NM
  FP --> RENDER
  FP --> NM
  TL --> DB
```

## 6. API list

| Method | URL | Kon | Shu | Body / Query | Response |
|--------|-----|-----|-----|--------------|----------|
| POST | `/api/v1/newsletter` | Public | Signup | `{ email }` | 201 signup |
| GET | `/api/v1/newsletter` | Admin | All signups | — | list |
| GET | `/api/v1/newsletter/templates` | Admin | All templates | — | list |
| POST | `/api/v1/newsletter/templates` | Admin | Create template | template fields | 201 |
| POST | `/api/v1/newsletter/templates/preview` | Admin | HTML preview | partial fields | `{ html }` |
| POST | `/api/v1/newsletter/templates/images` | Admin | Upload image | multipart `image` | `{ url }` |
| GET | `/api/v1/newsletter/templates/:templateId` | Admin | One template | — | template |
| PUT | `/api/v1/newsletter/templates/:templateId` | Admin | Update | template fields | template |
| DELETE | `/api/v1/newsletter/templates/:templateId` | Admin | Delete | — | null data |
| POST | `/api/v1/newsletter/templates/:templateId/test` | Admin | Test to self | — | `{ email }` |
| POST | `/api/v1/newsletter/templates/:templateId/send` | Admin | Send campaign | optional `{ emails[] }` | `{ total, sent, failed }` |
| POST | `/api/v1/contacts` | Public | Contact form | name, email, about, message, ... | 201 contact |
| GET | `/api/v1/contacts` | Admin | All messages | — | list |
| GET | `/api/v1/contacts/unanswered-count` | Admin | Pending count | — | `{ count }` |
| POST | `/api/v1/contacts/:contactId/reply` | Admin | Email reply | `{ subject, message }` | contact |

## 7. Code explanation

### `renderEmail` — HTML email safe

- `escapeHtml` XSS thi bachave.
- Table layout Outlook mate.
- First image cover; biji images 2-column gallery.
- `emailImageUrl` Cloudinary transform — width limit, webp→jpg.
- Optional `code` — large “Your code” block (password-reset OTP).
- Optional `footer` — default newsletter line; auth reset custom footer pass kare.
- Returns `{ html, text }` for multipart-aware clients.

### `deliverEmail` — one recipient per send

```javascript
for (const email of emails) {
  await transporter.sendMail({ ...content, from, to: email })
}
```

Subscribers ek bija ni email list ma **dekhatu nathi** (no single To with many addresses).

### Contact quoted reply

```javascript
const quotedLines = originalMessage.split('\n').map(line => `> ${line}`)
```

Classic email reply style plain text ma.

## 8. Database model

### Newsletter (`Newsletter`)

| Field | Meaning |
|-------|---------|
| `email` | Subscriber address (required) |
| `createdAt` | Signup time |

### EmailTemplate (`EmailTemplate`)

| Field | Meaning |
|-------|---------|
| `name` | Admin label |
| `subject` | Email subject line |
| `heading` | Optional H1 in HTML |
| `message` | Main body (plain → paragraphs) |
| `images[]` | `{ url, alt }` max 6 in validation |
| `buttonText` / `buttonUrl` | CTA pair |
| `lastSentAt` | Last successful broadcast |
| timestamps | created/updated |

### Contact (`Contact`)

| Field | Meaning |
|-------|---------|
| `userId` | Optional link if logged-in user (form not auto-set in service) |
| `name`, `email`, `whatsappNumber` | Visitor info |
| `about` | Enum: order / shopping / selling / other |
| `message` | Original text |
| `repliedAt` | null = pending; Date = answered |
| timestamps | created/updated |

## 9. Important rules / edge cases

- Mail **off** in `.env` → contact reply, newsletter send, ane password-reset OTP `503`.
- Empty subscriber list on broadcast → `400 There are no newsletter subscribers to email`.
- Send with partial SMTP failures → HTTP 200 with `failed > 0` possible; test/reply treat any fail as `502`.
- Contact **one reply only** per message (`repliedAt`).
- Template delete **does not** delete Cloudinary images.
- Newsletter signup duplicate → 409 generic duplicate message.
- `MAIL_FROM_NAME` optional — default display name `ORLA`.

**Mail env vars (no rename):** `MAIL_HOST`, `MAIL_PORT`, `MAIL_PASSWORD`, `MAIL_FROM_EMAIL`, `MAIL_FROM_NAME`.

## 10. Common errors and their meaning

| Error message | Kem aave che | Fix |
|---------------|--------------|-----|
| `Email delivery is not configured` | Mail env missing | `.env` SMTP set |
| `There are no newsletter subscribers to email` | Empty list on broadcast | Signups or pass `emails` |
| `The test email could not be delivered` | SMTP fail for test | SMTP logs / credentials |
| `The reply could not be delivered` | Contact reply SMTP fail | Same |
| `This message has already been answered` | Second reply | Expected — one reply |
| `Contact message not found` | Bad contactId | Valid 24-char id |
| `Email template not found` | Bad templateId | Check id |
| `Upload the image first` | Image URL not Cloudinary | Use templates/images |
| `Fill in both the button text and the button link, or neither` | Half button | Both or clear both |
| `A record with this value already exists` | Duplicate newsletter email | Use other email |
| `Validation failed` | Zod | Fix body fields |

## 11. Yaad rakhva jevi vaato

- **Ek mail engine** — `deliverEmail` contact + newsletter + auth OTP mate.
- Templates = **render** + **send** alag; preview email network use nathi.
- Password-reset OTP pan `renderEmail` use kare (`code` + custom `footer`) — `01-auth.md`.
- Public endpoints spam protect nathi ahiya — rate limit infra level par joi shake.
- Roman Gujarati docs — code comments English (project style).
- API messages ane routes **change nathi** karya — fakt readability + docs.