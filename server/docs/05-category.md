# 05 — Category module

## 1. Aa module shu kaam kare che?

Product categories ni tree manage kare che (Men → Jeans → Cotton).
Public list/get, admin create/update/deactivate, banner/main image upload.
Har category par `path` field — "men/jeans" jevu — tree search mate.

## 2. Real life example

Admin "Men" category banave, pachi parent = Men sathe "Jeans" banave.
`refreshPaths` path `"men/jeans"` lakhe.
Storefront `GET /categories` thi active list jove.
Active product haji category use kare to delete (deactivate) block thay.

## 3. Files list

| File | Job |
|------|-----|
| `category.routes.js` | Public GET + admin CRUD + images |
| `category.controller.js` | Thin handlers |
| `category.service.js` | Tree create/update/delete + path refresh |
| `category-path.js` | `refreshPaths()` — badha paths rewrite |
| `category-image.service.js` | Banner/main Cloudinary |
| `category.model.js` | Schema |
| `category.validation.js` | Zod |

## 4. Full process step by step

1. Create: slug unique check → optional active parent → create → `refreshPaths`.
2. List: only `status: active`, name sort, cache middleware.
3. Update parent: self-parent ban → error; child ni andar move ban → error.
4. Inactive/delete: children parent up move; active products hoy to 409.
5. Image: type `banner` | `main`, field `image`, Cloudinary folder `markethub/categories`.

## 5. Flow diagram

```text
Admin create → Category.create → refreshPaths()
Public GET / → cacheResponse → getCategories (active only)
Delete → status inactive → children.parent = this.parent → refreshPaths
```

## 6. API list

| Method | URL | Kon | Shu | Body | Response |
|--------|-----|-----|-----|------|----------|
| GET | `/api/v1/categories` | Public | List active | — | categories array |
| GET | `/api/v1/categories/:categoryId` | Public | One active | — | category |
| POST | `/api/v1/categories` | Admin | Create | name, slug, description?, parent? | category |
| PATCH | `/api/v1/categories/:categoryId` | Admin | Update | partial | category |
| DELETE | `/api/v1/categories/:categoryId` | Admin | Soft deactivate | — | message |
| PUT | `/api/v1/categories/:id/images/:type` | Admin | Upload | multipart `image` | category |
| DELETE | `/api/v1/categories/:id/images/:type` | Admin | Remove image | — | category |

`:type` = `banner` | `main`

## 7. Code explanation

```javascript
if (parent.path.startsWith(`${category.path}/`)) {
  throw new ApiError(400, "A category cannot be moved inside its own child");
}
```

- Cycle rokva: parent path already aa category path thi start thay to move invalid.

## 8. Database model

| Field | Meaning |
|-------|---------|
| `userId` | Admin who created |
| `name` / `slug` | Display / URL |
| `path` | Full slug chain |
| `parent` | Parent category or null |
| `bannerImage` / `mainImage` | URLs |
| `bannerImagePublicId` / `mainImagePublicId` | Cloudinary ids |
| `status` | active / inactive |

## 9. Important rules / edge cases

- Soft delete only (inactive) — hard delete nathi.
- Active products → cannot deactivate.
- Server start par pan `refreshPaths()` (`server.js`).
- Public list cached (`cacheResponse`).

## 10. Common errors

| Message | Kem | Fix |
|---------|-----|-----|
| `Category with this slug already exists` | Duplicate slug | Bijo slug |
| `Parent category not found or inactive` | Bad parent | Active parent |
| `A category cannot be its own parent` | parent = self | Fix parent |
| `A category cannot be moved inside its own child` | Cycle | Fix parent |
| `Cannot deactivate category with active products` | Products linked | Move/archive products |
| `Category not found or inactive` | Public get | Active id |

## 11. Yaad rakhva jevi vaato

- Tree = parent + path string.
- Delete = deactivate + reparent children.
- Images banner/main alag fields.
- `checkActiveCategories` product module pan use kare.
