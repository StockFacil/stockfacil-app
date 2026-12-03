# Data Model

Owner: Ney  
Source of truth: `prisma/schema.prisma`

## Entity-Relationship Diagram

```mermaid
erDiagram
    CATEGORY ||--o{ PRODUCT : "contains"
    PRODUCT ||--o{ MOVEMENT : "records"
    USER ||--o{ MOVEMENT : "performs"

    USER {
        Int id PK
        String name
        String email UK
        String passwordHash
        Role role
        DateTime createdAt
    }

    CATEGORY {
        Int id PK
        String name UK
        String description
        DateTime createdAt
    }

    PRODUCT {
        Int id PK
        String sku UK
        String name
        String description
        Float price
        Int stock
        Int minStock
        Int categoryId FK
        DateTime createdAt
        DateTime updatedAt
    }

    MOVEMENT {
        Int id PK
        MovementType type
        Int quantity
        String reason
        Int productId FK
        Int userId FK
        DateTime createdAt
    }
```

### Key Relationships

- **1 Category → N Products**: every product belongs to a category (`Product.categoryId` references `Category.id`).
- **1 Product → N Movements**: a product accumulates multiple stock-in, stock-out, and adjustment movements (`Movement.productId` references `Product.id`).
- **1 User → N Movements**: every movement is audited with the authenticated user who registered it (`Movement.userId` references `User.id`).

### Enumerations

- **`Role`**: `ADMIN` (full access, including product and category CRUD) and `EMPLOYEE` (read access and stock movement registration).
- **`MovementType`**: `IN` (adds to stock), `OUT` (subtracts from stock), and `ADJUSTMENT` (sets stock directly to an exact value).

---

## Entity Dictionary

### `User`

| Field | Type | Constraints | Purpose |
| --- | --- | --- | --- |
| `id` | `Int` | `@id`, `@default(autoincrement())` | Unique user identifier |
| `name` | `String` | Required | Display name shown in the UI and audit records |
| `email` | `String` | `@unique`, required | Email address used to sign in |
| `passwordHash` | `String` | Required | Password hashed with `bcryptjs` (never stored in plain text) |
| `role` | `Role` | `@default(EMPLOYEE)` | Role for access control (`ADMIN` or `EMPLOYEE`) |
| `createdAt` | `DateTime` | `@default(now())` | Account creation timestamp |
| `movements` | `Movement[]` | Inverse relation | History of stock movements registered by this user |

### `Category`

| Field | Type | Constraints | Purpose |
| --- | --- | --- | --- |
| `id` | `Int` | `@id`, `@default(autoincrement())` | Unique category identifier |
| `name` | `String` | `@unique`, required | Unique category name |
| `description` | `String?` | Optional (`null`) | Brief description of the products grouped in this category |
| `createdAt` | `DateTime` | `@default(now())` | Category creation timestamp |
| `products` | `Product[]` | Inverse relation | Products assigned to this category |

### `Product`

| Field | Type | Constraints | Purpose |
| --- | --- | --- | --- |
| `id` | `Int` | `@id`, `@default(autoincrement())` | Unique product identifier |
| `sku` | `String` | `@unique`, required | Unique SKU code used to identify the item in inventory |
| `name` | `String` | Required | Commercial product name |
| `description` | `String?` | Optional (`null`) | Additional product details |
| `price` | `Float` | Required (`> 0` in Zod validation) | Unit price used to calculate total inventory value |
| `stock` | `Int` | `@default(0)` | Current quantity available in inventory |
| `minStock` | `Int` | `@default(5)` | Minimum threshold used to trigger low-stock alerts (`stock < minStock`) |
| `categoryId` | `Int` | FK to `Category.id`, `@@index([categoryId])` | Category this product belongs to (indexed for fast filtering) |
| `createdAt` | `DateTime` | `@default(now())` | Product creation timestamp |
| `updatedAt` | `DateTime` | `@updatedAt` | Last modification timestamp |
| `movements` | `Movement[]` | Inverse relation | History of incoming, outgoing, and adjustment movements |

### `Movement`

| Field | Type | Constraints | Purpose |
| --- | --- | --- | --- |
| `id` | `Int` | `@id`, `@default(autoincrement())` | Unique movement identifier |
| `type` | `MovementType` | Required (`IN`, `OUT`, `ADJUSTMENT`) | Type of stock operation applied |
| `quantity` | `Int` | Required (`> 0` for `IN`/`OUT`, `>= 0` for `ADJUSTMENT`) | Quantity added, subtracted, or exact target stock level |
| `reason` | `String?` | Optional (`null`) | Note or reason for the movement (e.g., restock, sale, physical count) |
| `productId` | `Int` | FK to `Product.id` (`onDelete: Cascade`), `@@index([productId])` | Product affected by the movement |
| `userId` | `Int` | FK to `User.id` | Authenticated user who registered the movement (taken from the session) |
| `createdAt` | `DateTime` | `@default(now())` | Exact timestamp of the movement (used for daily dashboard metrics) |

---

## Design Decisions

1. **Why SQLite with Prisma 6?**
   - Prisma 6 (`^6.19.3`) provides native, stable SQLite support, whereas Prisma 8 dropped support for SQLite.
   - SQLite stores the entire database in a single local file (`prisma/dev.db`), eliminating the need to run an external database server and allowing every team member to run `npx prisma migrate dev` and `npx prisma db seed` in seconds with a reproducible setup.
   - Prisma automatically parameterizes all queries, preventing SQL injection (SEG-04).

2. **Why is stock updated inside a transaction (`prisma.$transaction`)?**
   - Registering a movement requires three inseparable steps: reading the current product stock, verifying that an outgoing (`OUT`) movement does not produce negative stock, and executing both `product.update` and `movement.create`.
   - Wrapping all steps in `prisma.$transaction` guarantees **atomicity**: if any step fails, the entire operation is rolled back so a movement is never recorded without updating the product stock (or vice versa).

3. **Why `onDelete: Cascade` on `Movement`?**
   - `Movement.product` uses `onDelete: Cascade` so that when an `ADMIN` deletes a test or discontinued product, its historical movements are deleted automatically and no orphaned records remain to break referential integrity.

4. **Why is deleting a category with products blocked?**
   - Unlike movements, products are the core inventory catalog. Cascade-deleting a category could accidentally wipe out dozens of products.
   - Therefore, `DELETE /api/categories/:id` checks `_count.products` and returns `409 Conflict` with a clear message if associated products still exist, requiring them to be reassigned or deleted first.
