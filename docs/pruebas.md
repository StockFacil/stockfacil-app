# Backend Test Report (CRUD + REST API + OWASP Security)

## Communication Mechanisms Verification

Start the required processes in separate terminals:

```bash
npm run dev
npm run realtime:server
npm run grpc:server
npm run soap:server
```

### Environment setup

Set these variables in `.env`:

```text
WEBHOOK_SECRET=<shared HMAC secret>
REALTIME_URL=http://localhost:4001
NEXT_PUBLIC_REALTIME_URL=http://localhost:4001
REALTIME_SECRET=<shared realtime secret>
REALTIME_PORT=4001
GRPC_PORT=50051
SOAP_PORT=8001
```

Keep the demo values in `.env.example` as placeholders. Use `npx prisma db seed` after setting the seed password variables.

### Supplier webhook

With Next.js running:

```bash
npx tsx src/modules/webhook/send-test.ts
```

| Check | Expected |
| --- | --- |
| Valid HMAC-SHA256 signature | `201` and an increase in the product stock |
| Invalid signature | `401 {"error":"Invalid signature"}` |
| Missing signature | `401 {"error":"Invalid signature"}` |
| Quantity as zero or a decimal, missing SKU/reference, or invalid JSON | `400` |
| Unknown SKU | `404 {"error":"Product not found"}` |

The test script must explicitly verify the valid request and invalid-signature request.

### Real-time server

Check that the server is running:

```bash
curl.exe -i http://localhost:4001/health
```

Expected: `200 OK` with a JSON response containing `status: "ok"`.

Check the protected publish endpoint without a secret:

```bash
curl.exe -i -X POST http://localhost:4001/emit -H "Content-Type: application/json" -d "{\"event\":\"stock:low\",\"payload\":{\"productId\":1}}"
```

Expected: `401` `{"error":"Invalid realtime secret"}`.

Check a valid emit:

```bash
curl.exe -i -X POST http://localhost:4001/emit -H "Content-Type: application/json" -H "x-realtime-secret: <REALTIME_SECRET>" -d "{\"event\":\"stock:low\",\"payload\":{\"productId\":1,\"sku\":\"BEV-003\",\"name\":\"Orange juice 1 L\",\"stock\":6,\"minStock\":10}}"
```

Expected: `200`, with a JSON response containing `delivered: true`.

Register an `OUT` movement that makes `stock < minStock`. The API must still return `201` even if the real-time server is offline; the low-stock notification should then fail only in the server log.

### GraphQL

Open `http://localhost:3000/api/graphql` in a browser with an active session.

Product query:

```graphql
query {
  products(search: "milk") {
    id
    sku
    name
    stock
    lowStock
  }
}
```

Expected: `200` with an array of matching products. It should include only matches for name or SKU.

Admin category mutation:

```graphql
mutation {
  createCategory(name: "Frozen", description: "Frozen food") {
    id
    name
    description
  }
}
```

Expected as `ADMIN`: `200` with a GraphQL `data` object containing the created category.

Expected as `EMPLOYEE` or without a session: GraphQL data should contain an error with message `Forbidden`.

### gRPC

In a separate terminal:

```bash
npm run grpc:client BEV-001
```

Expected:

- `GetStock("BEV-001")` prints the stock reply.
- `ListLowStock()` prints a table containing products whose stock is below `minStock`.

Unknown SKU check:

```bash
npm run grpc:client UNKNOWN-SKU
```

Expected: `GetStock("UNKNOWN-SKU") -> error NOT_FOUND: Product UNKNOWN-SKU not found`.

### SOAP

In a separate terminal:

```bash
npm run soap:client DAI-002
```

Expected:

- The SOAP XML request and response envelopes are printed.
- `GetProductPrice("DAI-002")` returns `found: true`, the product name, price, and `USD` currency.

Unknown SKU check:

```bash
npm run soap:client UNKNOWN-SKU
```

Expected: `found: false`.

Verify the WSDL in a browser or with:

```bash
curl.exe -i "http://localhost:8001/wsdl?wsdl"
```

Expected: `200` with XML/WSDL content.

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
