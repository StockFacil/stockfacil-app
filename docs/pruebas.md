# Backend Test Report (CRUD + REST API + OWASP Security)

Owner: Ney  
Branches: `feature/backend-crud`, `docs/architecture-and-security`

Tests executed against the local Next.js 16 server using the SQLite database seeded with `npx prisma db seed` (2 users: `ADMIN` and `EMPLOYEE`, 4 categories, and 15 products).

## Authentication & Permissions (SEG-03 / RF-01 / RF-02)

| Case | Expected Result | Observed Result | Fix |
| --- | --- | --- | --- |
| `GET /api/products` without session | `401` `{ "error": "Authentication required" }` | `401` `{ "error": "Authentication required" }` | None |
| `GET /api/categories` without session | `401` `{ "error": "Authentication required" }` | `401` `{ "error": "Authentication required" }` | None |
| `GET /api/movements` without session | `401` `{ "error": "Authentication required" }` | `401` `{ "error": "Authentication required" }` | None |
| `GET /api/dashboard` without session | `401` `{ "error": "Authentication required" }` | `401` `{ "error": "Authentication required" }` | None |
| `GET /api/products` as `EMPLOYEE` | `200` with paginated product list | `200` (`total: 15`) | None |
| `POST /api/products` as `EMPLOYEE` | `403` permission denied | `403` `{ "error": "You do not have permission to perform this action" }` | None |
| `DELETE /api/products/1` as `EMPLOYEE` | `403` permission denied | `403` `{ "error": "You do not have permission to perform this action" }` | None |
| `POST /api/categories` as `EMPLOYEE` | `403` permission denied | `403` `{ "error": "You do not have permission to perform this action" }` | None |

## Products & Search (CRUD + RF-05)

| Case | Expected Result | Observed Result | Fix |
| --- | --- | --- | --- |
| `GET /api/products?search=water&page=1&limit=5` | `200` with `{ data, total, page, totalPages }` filtered by name/SKU | `200` (`total: 1`, `page: 1`, `totalPages: 1`) | None |
| `GET /api/products?lowStock=true` | `200` returning only products where `stock < minStock` | `200` (`total: 4`, all with `stock < minStock`) | None |
| `GET /api/products?categoryId=1&page=1&limit=2` | `200` filtered by category and paginated | `200` (`data.length: 2`, `total: 4`, `totalPages: 2`) | None |
| `POST /api/products` as `ADMIN` with negative price (`-5`) | `400` Zod validation error message | `400` `{ "error": "Price must be greater than 0" }` | None |
| `POST /api/products` as `ADMIN` with valid payload | `201` created product with its category | `201` product created (`id: 16`) | None |
| `POST /api/products` with duplicate SKU (`TST-001`) | `409` controlled error without leaking Prisma details | `409` `{ "error": "A product with this SKU already exists" }` | None |
| `GET /api/products/abc` (non-numeric ID) | `400` invalid ID | `400` `{ "error": "Invalid product ID" }` | None |
| `GET /api/products/999999` (non-existent) | `404` product not found | `404` `{ "error": "Product not found" }` | None |
| `GET /api/products/:id` existing | `200` product details | `200` (`sku: "TST-001"`) | None |
| `PUT /api/products/:id` as `ADMIN` | `200` updated product | `200` (`name: "Test Product Updated"`) | None |
| `DELETE /api/products/:id` as `ADMIN` | `200` deleted product | `200` `{ "data": { "id": 16 } }` | None |

## Categories (CRUD)

| Case | Expected Result | Observed Result | Fix |
| --- | --- | --- | --- |
| `GET /api/categories` with session | `200` list of categories | `200` (4 seeded categories) | None |
| `DELETE /api/categories/1` (with associated products) | `409` clear message indicating products exist | `409` `{ "error": "Cannot delete a category that has associated products" }` | None |
| `POST /api/categories` as `ADMIN` with valid payload | `201` created category | `201` (`id: 5`) | None |
| `POST /api/categories` with duplicate name | `409` duplicate category error | `409` `{ "error": "A category with this name already exists" }` | None |
| `PUT /api/categories/:id` as `ADMIN` | `200` updated category | `200` (`name: "Test Category Renamed"`) | None |
| `DELETE /api/categories/:id` without products | `200` deleted category | `200` `{ "data": { "id": 5 } }` | None |

## Inventory Movements (`prisma.$transaction`)

| Case | Expected Result | Observed Result | Fix |
| --- | --- | --- | --- |
| `POST /api/movements` `IN` (+5) as `EMPLOYEE` sending `userId: 9999` in body | `201`, stock increases from 10 to 15 and `userId` is taken from session (`2`), ignoring body | `201` (`stock: 15`, `userId: 2`) | None |
| `POST /api/movements` `OUT` (-100) exceeding available stock | `400` prevents negative stock and leaves product unchanged | `400` `{ "error": "Insufficient stock (available: 15)" }` | None |
| `POST /api/movements` `OUT` (-3) valid | `201`, stock decreases from 15 to 12 | `201` (`stock: 12`) | None |
| `POST /api/movements` `ADJUSTMENT` (7) valid | `201`, stock is set to exactly 7 | `201` (`stock: 7`) | None |
| `GET /api/movements?productId=:id` | `200` movement history for the product | `200` (`total: 3`) | None |

## Dashboard (RF-06)

| Case | Expected Result | Observed Result | Fix |
| --- | --- | --- | --- |
| `GET /api/dashboard` with session | `200` with `totalProducts`, `lowStockCount`, `lowStockProducts`, `inventoryValue`, and `todayMovementsCount` (uncached) | `200` (`totalProducts: 16`, `lowStockCount: 4`, `inventoryValue: 554.3`, `todayMovementsCount: 3`) | None |

## Backend Security Tests (OWASP Matrix Evidence)

| Case | Control | Expected Result | Observed Result | Fix |
| --- | --- | --- | --- | --- |
| `GET /api/products?search=' OR 1=1 --` with session | SEG-04 (Injection) | `200` with 0 results and no SQL error | `200` `{"data":[],"total":0,"page":1,"totalPages":0}` | None |
| `POST /api/products` with header `Origin: http://evil.com` | SEG-07 (CSRF) | `403` `"Cross-site request blocked"` | `403` `{"error":"Cross-site request blocked"}` | None |
| `POST /api/auth/login` with wrong password (`admin@stockfacil.com`) and with non-existent email (`nobody@stockfacil.com`) | SEG-02 (Authentication) | Both return `401` with the exact same message without revealing existing emails | Both returned `401` `{"error":"Invalid email or password"}` | None |
| `POST /api/auth/login` with invalid email (`not-an-email`) and with empty body | SEG-01 (Input Validation) | `400` rejecting invalid input | Invalid email: `400` `{"error":"Please enter a valid email and password"}`; empty body: `400` `{"error":"Invalid request body"}` | None |
| Open `/` without session and open `/admin` with `EMPLOYEE` session | SEG-03 (Authorization) | `/` without session redirects to `/login`; `/admin` as employee redirects to `/?denied=1` | `GET /` unauthenticated: `307` `Location: /login?from=%2F`; `GET /admin` as `EMPLOYEE`: `307` `Location: /?denied=1` | None |
| Inspect error responses (duplicate SKU `409`, missing product `404`, category with products `409`, CSRF `403`, login `400`/`401`) | SEG-06 (Error Handling) | No response exposes Prisma text, SQL statements, stack traces, or internal server paths | Verified (`409` `"A product with this SKU already exists"`, `404` `"Product not found"`, `409` `"Cannot delete a category that has associated products"`); 0 Prisma/stack/path leaks | None |
| `POST /api/auth/logout` followed by `GET /api/auth/me` | SEG-02 (Session Termination) | `logout` clears the cookie (`Max-Age=0`) and `GET /api/auth/me` returns `401` | `POST /api/auth/logout`: `200` (`Set-Cookie: stockfacil_session=; Max-Age=0; HttpOnly; SameSite=strict`); `GET /api/auth/me`: `401` `{"error":"Authentication required"}` | None |
