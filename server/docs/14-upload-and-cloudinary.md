# 14 — Upload and Cloudinary

## 1. Aa module shu kaam kare che?

ORLA par photos ane videos **Cloudinary** (cloud storage) par upload thay.
Aa folder ma **shared helpers** che — koi pan HTTP route direct ahiya nathi.
User profile, category, product, seller logo, review media, newsletter template images — badha `upload.service.js` ane `review-media.service.js` use kare.

Buffer (memory) thi upload → Cloudinary URL + `publicId` male → DB ma save thay.
Delete pan `publicId` thi thatu.

## 2. Real life example

Neha product review lakh e che ane 2 photo + 1 short video add kare.
Multer middleware files `req.files.images` ane `req.files.video` ma mukhe.
`getReviewFiles` ek list banave.
`assertMediaLimits` check kare: max **4** photos, **1** video.
`uploadReviewFiles` har file Cloudinary par mokle folder `markethub/...` niche.
Jyare upload vachche fail thay, je files upload thai gai hoy te `deleteReviewMedia` thi rollback thay.

## 3. Files list

| File | Job |
|------|-----|
| `upload.service.js` | `uploadToCloudinary`, `deleteFromCloudinary` |
| `review-media.service.js` | Review multer files, limits, batch upload/delete |
| `config/cloudinary.js` | `cloud_name`, `api_key`, `api_secret` from env |

**Uses upload (bija modules):** `user.service`, `category-image.service`, `product-image.service`, `seller.service`, `variant.service`, `email-template.service`, review modules.

## 4. Full process step by step

### Generic image upload
1. Route layer multer thi `file.buffer` lay (size/type limits middleware ma).
2. Service `uploadToCloudinary(buffer, folder, resourceType)`.
3. `file-type` buffer thi MIME detect kare.
4. HEIC/HEIF/TIFF/BMP → Cloudinary ne `format: 'jpg'` aape (browser support).
5. Stream pipe `upload_stream` → `{ url, publicId }`.
6. Model ma url + publicId save; purani image hoy to `deleteFromCloudinary(oldPublicId)`.

### Review media upload
1. Controller `getReviewFiles(req)` call kare.
2. `assertMediaLimits` — error messages fixed (`You can add up to 4 photos`, etc.).
3. `uploadReviewFiles(files, folder)` sequential upload.
4. Return `[{ kind, url, publicId }, ...]`.

### Delete
1. `deleteFromCloudinary(publicId, 'image' | 'video')`.
2. `publicId` empty hoy to skip (`null` return).
3. Review cleanup ma delete fail → swallow (main flow continue).

## 5. Flow diagram

```text
HTTP + multer → file.buffer
       ↓
fileTypeFromBuffer (optional JPG conversion)
       ↓
Readable.from(buffer) → cloudinary.uploader.upload_stream
       ↓
{ secure_url, public_id } → saved on Product / User / Review / ...
       ↓
Replace image? → destroy(old publicId)
```

## 6. API list

Aa module par **alag public REST route nathi**. Upload endpoints bija modules par che, udaharan:

| Method | URL | Kon | Shu | Notes |
|--------|-----|-----|-----|-------|
| POST | `/api/v1/newsletter/templates/images` | Admin | Template email image | field `image`, uses `uploadToCloudinary` |
| PATCH | `/api/v1/users/me/profile-image` | User | Profile photo | (see `03-user-and-address.md`) |
| POST | review routes | Customer | Review photos/video | `review-media.service` |

Cloudinary credentials: env `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.

## 7. Code explanation

### Promise around upload_stream

```javascript
const uploadStream = cloudinary.uploader.upload_stream(options, onFinish)
Readable.from(buffer).pipe(uploadStream)
```

Cloudinary SDK callback-based che — Promise thi async/await sarakhu lage.

### Review rollback

```javascript
try {
  for (const { file, kind } of files) {
    uploaded.push(await uploadOne(...))
  }
} catch (error) {
  await deleteReviewMedia(uploaded)
  throw error
}
```

Vachche fail thay to partial upload na reh — data consistency.

### Resource type

- `image` — photos, logos, categories.
- `video` — review video (`resource_type: 'video'`).

## 8. Database model

Upload module **pothu schema nathi**. URLs ane publicIds bija models par store thay, udaharan:

| Module | Typical fields |
|--------|----------------|
| Product | image URLs + `*PublicId` |
| User | `profileImage`, `profileImagePublicId` |
| Review | embedded media `{ kind, url, publicId }` |
| Email template | `images[].url` (Cloudinary HTTPS only in Zod) |

## 9. Important rules / edge cases

- Files mostly **memory storage** (buffer) — size limit multer par.
- Newsletter template images: validation URL **must** start with `https://res.cloudinary.com/{cloud_name}/image/upload/`.
- `deleteFromCloudinary` after DB update fail → orphan file Cloudinary par reh sakay (manual cleanup).
- Review limits: **4** images, **1** video — error text change nathi karto (API contract).
- HEIC phone photos → JPG on upload (MIME list fixed in code).

## 10. Common errors and their meaning

| Error message | Kem aave che | Kevi rite fix |
|---------------|--------------|---------------|
| `File is too large` | Multer LIMIT_FILE_SIZE | Nanu file / limit joi `upload.middleware` |
| `Too many files, or a file in the wrong field` | Wrong multer field name | `images` / `video` correct field |
| `You can add up to 4 photos` | Review limit | Photos ghatavo |
| `You can add 1 video` | Review video limit | Ek j video |
| `Upload the image first` | Template image URL not Cloudinary | Pehla `/templates/images` upload |
| Cloudinary / network error | Bad credentials or network | `.env` Cloudinary keys check |

## 11. Yaad rakhva jevi vaato

- **upload/** = library, route nathi — koi pan feature file upload kare to ahiya thi import.
- `publicId` delete mate jaruri — URL thi destroy direct nathi.
- `review-media.service` = review-specific rules; generic upload `upload.service.js`.
- Cloudinary config `secure: true` — HTTPS URLs.
- Behavior ane env var names **change nathi** — fakt code/readability improve.