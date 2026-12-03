# Backend REST API Documentation

Owner: Ney

## Conventions

- **Authentication**: All endpoints under `/api/products`, `/api/categories`, `/api/movements`, and `/api/dashboard` require a valid session cookie (`stockfacil_session`) obtained via `POST /api/auth/login`.
- **Authorization**:
  - Any authenticated user (`ADMIN` or `EMPLOYEE`) can read data (`GET`) and register stock movements (`POST /api/movements`).
  - Only `ADMIN` users can create, update, or delete products and categories (`POST`, `PUT`, `DELETE`).
- **Response format**:
  - Success: `{ "data": ... }` (paginated lists also include `total`, `page`, and `totalPages`).
  - Error: `{ "error": "Human-readable message" }` with HTTP status `400`, `401`, `403`, `404`, `409`, or `500`.
- **Validation**: All request bodies are validated server-side using shared Zod schemas in `src/model/` (`product.ts`, `category.ts`, `movement.ts`).

## Endpoints overview

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/products` | Any session | List products with search, category/lowStock filters, and pagination (RF-05) |
| `POST` | `/api/products` | `ADMIN` | Create a new product |
| `GET` | `/api/products/:id` | Any session | Get a single product by ID |
| `PUT` | `/api/products/:id` | `ADMIN` | Update an existing product |
| `DELETE` | `/api/products/:id` | `ADMIN` | Delete a product (cascades its movements) |
| `GET` | `/api/categories` | Any session | List all categories with product counts |
| `POST` | `/api/categories` | `ADMIN` | Create a new category |
| `GET` | `/api/categories/:id` | Any session | Get a single category by ID |
| `PUT` | `/api/categories/:id` | `ADMIN` | Update an existing category |
| `DELETE` | `/api/categories/:id` | `ADMIN` | Delete an empty category (`409` if it has products) |
| `GET` | `/api/movements` | Any session | List stock movements with optional `productId`, `type`, and pagination |
| `POST` | `/api/movements` | Any session | Register a stock movement (`IN`, `OUT`, or `ADJUSTMENT`) atomically |
| `GET` | `/api/dashboard` | Any session | Inventory summary: total products, low-stock alerts, value, today's movements (RF-06) |

---

## Products

### `GET /api/products`

Query parameters:

- `search` (optional): matches product `name` or `sku`.
- `categoryId` (optional): filters by category ID.
- `lowStock` (optional): set to `true` to return only products where `stock < minStock`.
- `page` (optional, default `1`): page number.
- `limit` (optional, default `10`, max `50`): items per page.

Example request:

```http
GET /api/products?search=water&categoryId=1&page=1&limit=10
Cookie: stockfacil_session=<token>
```

Example response (`200 OK`):

```json
{
  "data": [
    {
      "id": 1,
      "sku": "BEV-001",
      "name": "Mineral water 500 ml",
      "description": null,
      "price": 0.5,
      "stock": 120,
      "minStock": 24,
      "categoryId": 1,
      "category": {
        "id": 1,
        "name": "Beverages",
        "description": "Soft drinks, water and juices"
      }
    }
  ],
  "total": 1,
  "page": 1,
  "totalPages": 1
}
```

### `POST /api/products`

Requires `ADMIN`.

Example request:

```http
POST /api/products
Content-Type: application/json
Cookie: stockfacil_session=<admin-token>

{
  "sku": "BEV-010",
  "name": "Sparkling water 500 ml",
  "description": "Carbonated mineral water",
  "price": 0.85,
  "stock": 50,
  "minStock": 12,
  "categoryId": 1
}
```

Example response (`201 Created`):

```json
{
  "data": {
    "id": 16,
    "sku": "BEV-010",
    "name": "Sparkling water 500 ml",
    "description": "Carbonated mineral water",
    "price": 0.85,
    "stock": 50,
    "minStock": 12,
    "categoryId": 1,
    "category": {
      "id": 1,
      "name": "Beverages",
      "description": "Soft drinks, water and juices"
    }
  }
}
```

### `GET /api/products/:id`

Example request:

```http
GET /api/products/1
Cookie: stockfacil_session=<token>
```

Example response (`200 OK`):

```json
{
  "data": {
    "id": 1,
    "sku": "BEV-001",
    "name": "Mineral water 500 ml",
    "description": null,
    "price": 0.5,
    "stock": 120,
    "minStock": 24,
    "categoryId": 1,
    "category": {
      "id": 1,
      "name": "Beverages",
      "description": "Soft drinks, water and juices"
    }
  }
}
```

### `PUT /api/products/:id`

Requires `ADMIN`.

Example request:

```http
PUT /api/products/1
Content-Type: application/json
Cookie: stockfacil_session=<admin-token>

{
  "sku": "BEV-001",
  "name": "Mineral water 500 ml (Pack)",
  "description": "Updated description",
  "price": 0.55,
  "stock": 120,
  "minStock": 24,
  "categoryId": 1
}
```

Example response (`200 OK`):

```json
{
  "data": {
    "id": 1,
    "sku": "BEV-001",
    "name": "Mineral water 500 ml (Pack)",
    "description": "Updated description",
    "price": 0.55,
    "stock": 120,
    "minStock": 24,
    "categoryId": 1,
    "category": {
      "id": 1,
      "name": "Beverages",
      "description": "Soft drinks, water and juices"
    }
  }
}
```

### `DELETE /api/products/:id`

Requires `ADMIN`.

Example request:

```http
DELETE /api/products/16
Cookie: stockfacil_session=<admin-token>
```

Example response (`200 OK`):

```json
{
  "data": {
    "id": 16
  }
}
```

---

## Categories

### `GET /api/categories`

Example request:

```http
GET /api/categories
Cookie: stockfacil_session=<token>
```

Example response (`200 OK`):

```json
{
  "data": [
    {
      "id": 1,
      "name": "Beverages",
      "description": "Soft drinks, water and juices",
      "_count": { "products": 4 }
    }
  ]
}
```

### `POST /api/categories`

Requires `ADMIN`.

Example request:

```http
POST /api/categories
Content-Type: application/json
Cookie: stockfacil_session=<admin-token>

{
  "name": "Bakery",
  "description": "Bread, pastries and cakes"
}
```

Example response (`201 Created`):

```json
{
  "data": {
    "id": 5,
    "name": "Bakery",
    "description": "Bread, pastries and cakes",
    "_count": { "products": 0 }
  }
}
```

### `GET /api/categories/:id`

Example request:

```http
GET /api/categories/1
Cookie: stockfacil_session=<token>
```

Example response (`200 OK`):

```json
{
  "data": {
    "id": 1,
    "name": "Beverages",
    "description": "Soft drinks, water and juices",
    "_count": { "products": 4 }
  }
}
```

### `PUT /api/categories/:id`

Requires `ADMIN`.

Example request:

```http
PUT /api/categories/5
Content-Type: application/json
Cookie: stockfacil_session=<admin-token>

{
  "name": "Fresh Bakery",
  "description": "Daily baked goods"
}
```

Example response (`200 OK`):

```json
{
  "data": {
    "id": 5,
    "name": "Fresh Bakery",
    "description": "Daily baked goods",
    "_count": { "products": 0 }
  }
}
```

### `DELETE /api/categories/:id`

Requires `ADMIN`. Returns `409 Conflict` if the category still has associated products.

Example request:

```http
DELETE /api/categories/5
Cookie: stockfacil_session=<admin-token>
```

Example response (`200 OK`):

```json
{
  "data": {
    "id": 5
  }
}
```

Conflict response when the category has products (`409 Conflict`):

```json
{
  "error": "Cannot delete a category that has associated products"
}
```

---

## Movements

### `GET /api/movements`

Query parameters:

- `productId` (optional): filter movements for a specific product.
- `type` (optional): `IN`, `OUT`, or `ADJUSTMENT`.
- `page` (optional, default `1`): page number.
- `limit` (optional, default `10`, max `50`): items per page.

Example request:

```http
GET /api/movements?productId=1&page=1&limit=10
Cookie: stockfacil_session=<token>
```

Example response (`200 OK`):

```json
{
  "data": [
    {
      "id": 1,
      "type": "IN",
      "quantity": 10,
      "reason": "Supplier delivery",
      "productId": 1,
      "userId": 2,
      "createdAt": "2026-12-03T01:30:00.000Z",
      "product": {
        "id": 1,
        "sku": "BEV-001",
        "name": "Mineral water 500 ml",
        "stock": 130
      },
      "user": {
        "id": 2,
        "name": "Employee",
        "email": "employee@stockfacil.com"
      }
    }
  ],
  "total": 1,
  "page": 1,
  "totalPages": 1
}
```

### `POST /api/movements`

Available to any authenticated user (`ADMIN` or `EMPLOYEE`). Runs inside `prisma.$transaction`:

- `IN`: adds `quantity` to product stock (`quantity > 0`).
- `OUT`: subtracts `quantity` from product stock (`quantity > 0`); returns `400` if it would make stock negative.
- `ADJUSTMENT`: sets product stock directly to `quantity` (`quantity >= 0`).
- `userId` is always taken from the authenticated session, never from the request body.

Example request:

```http
POST /api/movements
Content-Type: application/json
Cookie: stockfacil_session=<token>

{
  "productId": 1,
  "type": "OUT",
  "quantity": 5,
  "reason": "Counter sale"
}
```

Example response (`201 Created`):

```json
{
  "data": {
    "id": 2,
    "type": "OUT",
    "quantity": 5,
    "reason": "Counter sale",
    "productId": 1,
    "userId": 2,
    "createdAt": "2026-12-03T01:31:00.000Z",
    "product": {
      "id": 1,
      "sku": "BEV-001",
      "name": "Mineral water 500 ml",
      "stock": 125
    },
    "user": {
      "id": 2,
      "name": "Employee",
      "email": "employee@stockfacil.com"
    }
  }
}
```

---

## Dashboard (RF-06)

### `GET /api/dashboard`

Returns live inventory metrics (uncached via `await connection()`).

Example request:

```http
GET /api/dashboard
Cookie: stockfacil_session=<token>
```

Example response (`200 OK`):

```json
{
  "data": {
    "totalProducts": 15,
    "lowStockCount": 4,
    "lowStockProducts": [
      {
        "id": 13,
        "sku": "CLN-002",
        "name": "Bleach 1 L",
        "price": 1.15,
        "stock": 3,
        "minStock": 6,
        "categoryId": 4,
        "category": {
          "id": 4,
          "name": "Cleaning",
          "description": "Household cleaning products"
        }
      }
    ],
    "inventoryValue": 527.1,
    "todayMovementsCount": 2,
    "todayMovements": []
  }
}
```
