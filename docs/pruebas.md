# Pruebas del Backend (CRUD + API REST)

Responsable: Ney  
Rama: `feature/backend-crud`

Pruebas ejecutadas contra el servidor local de Next.js 16 sobre la base de datos SQLite sembrada con `npx prisma db seed` (2 usuarios: `ADMIN` y `EMPLOYEE`, 4 categorías y 15 productos).

## Autenticación y permisos (SEG-03 / RF-01 / RF-02)

| Caso | Resultado esperado | Resultado obtenido | Corrección |
| --- | --- | --- | --- |
| `GET /api/products` sin sesión | `401` `{ "error": "Authentication required" }` | `401` `{ "error": "Authentication required" }` | Ninguna |
| `GET /api/categories` sin sesión | `401` `{ "error": "Authentication required" }` | `401` `{ "error": "Authentication required" }` | Ninguna |
| `GET /api/movements` sin sesión | `401` `{ "error": "Authentication required" }` | `401` `{ "error": "Authentication required" }` | Ninguna |
| `GET /api/dashboard` sin sesión | `401` `{ "error": "Authentication required" }` | `401` `{ "error": "Authentication required" }` | Ninguna |
| `GET /api/products` como `EMPLOYEE` | `200` con listado paginado de productos | `200` (`total: 15`) | Ninguna |
| `POST /api/products` como `EMPLOYEE` | `403` sin permisos | `403` `{ "error": "You do not have permission to perform this action" }` | Ninguna |
| `DELETE /api/products/1` como `EMPLOYEE` | `403` sin permisos | `403` `{ "error": "You do not have permission to perform this action" }` | Ninguna |
| `POST /api/categories` como `EMPLOYEE` | `403` sin permisos | `403` `{ "error": "You do not have permission to perform this action" }` | Ninguna |

## Productos y búsqueda (CRUD + RF-05)

| Caso | Resultado esperado | Resultado obtenido | Corrección |
| --- | --- | --- | --- |
| `GET /api/products?search=water&page=1&limit=5` | `200` con `{ data, total, page, totalPages }` filtrando por nombre/SKU | `200` (`total: 1`, `page: 1`, `totalPages: 1`) | Ninguna |
| `GET /api/products?lowStock=true` | `200` solo productos con `stock < minStock` | `200` (`total: 4`, todos con `stock < minStock`) | Ninguna |
| `GET /api/products?categoryId=1&page=1&limit=2` | `200` filtrado por categoría y paginado | `200` (`data.length: 2`, `total: 4`, `totalPages: 2`) | Ninguna |
| `POST /api/products` como `ADMIN` con precio negativo (`-5`) | `400` mensaje de validación Zod | `400` `{ "error": "Price must be greater than 0" }` | Ninguna |
| `POST /api/products` como `ADMIN` con datos válidos | `201` producto creado con su categoría | `201` producto creado (`id: 16`) | Ninguna |
| `POST /api/products` con SKU duplicado (`TST-001`) | `409` error controlado sin filtrar detalles de Prisma | `409` `{ "error": "A product with this SKU already exists" }` | Ninguna |
| `GET /api/products/abc` (ID no numérico) | `400` ID inválido | `400` `{ "error": "Invalid product ID" }` | Ninguna |
| `GET /api/products/999999` (inexistente) | `404` producto no encontrado | `404` `{ "error": "Product not found" }` | Ninguna |
| `GET /api/products/:id` existente | `200` detalle del producto | `200` (`sku: "TST-001"`) | Ninguna |
| `PUT /api/products/:id` como `ADMIN` | `200` producto actualizado | `200` (`name: "Test Product Updated"`) | Ninguna |
| `DELETE /api/products/:id` como `ADMIN` | `200` producto eliminado | `200` `{ "data": { "id": 16 } }` | Ninguna |

## Categorías (CRUD)

| Caso | Resultado esperado | Resultado obtenido | Corrección |
| --- | --- | --- | --- |
| `GET /api/categories` con sesión | `200` listado de categorías | `200` (4 categorías sembradas) | Ninguna |
| `DELETE /api/categories/1` (con productos asociados) | `409` mensaje claro indicando que tiene productos | `409` `{ "error": "Cannot delete a category that has associated products" }` | Ninguna |
| `POST /api/categories` como `ADMIN` con datos válidos | `201` categoría creada | `201` (`id: 5`) | Ninguna |
| `POST /api/categories` con nombre duplicado | `409` categoría duplicada | `409` `{ "error": "A category with this name already exists" }` | Ninguna |
| `PUT /api/categories/:id` como `ADMIN` | `200` categoría actualizada | `200` (`name: "Test Category Renamed"`) | Ninguna |
| `DELETE /api/categories/:id` sin productos | `200` categoría eliminada | `200` `{ "data": { "id": 5 } }` | Ninguna |

## Movimientos de inventario (`prisma.$transaction`)

| Caso | Resultado esperado | Resultado obtenido | Corrección |
| --- | --- | --- | --- |
| `POST /api/movements` `IN` (+5) como `EMPLOYEE` enviando `userId: 9999` en el body | `201`, stock pasa de 10 a 15 y `userId` se toma de la sesión (`2`), ignorando el body | `201` (`stock: 15`, `userId: 2`) | Ninguna |
| `POST /api/movements` `OUT` (-100) superando el stock disponible | `400` impide stock negativo y no modifica el producto | `400` `{ "error": "Insufficient stock (available: 15)" }` | Ninguna |
| `POST /api/movements` `OUT` (-3) válido | `201`, stock pasa de 15 a 12 | `201` (`stock: 12`) | Ninguna |
| `POST /api/movements` `ADJUSTMENT` (7) válido | `201`, stock se fija exactamente en 7 | `201` (`stock: 7`) | Ninguna |
| `GET /api/movements?productId=:id` | `200` historial de movimientos del producto | `200` (`total: 3`) | Ninguna |

## Dashboard (RF-06)

| Caso | Resultado esperado | Resultado obtenido | Corrección |
| --- | --- | --- | --- |
| `GET /api/dashboard` con sesión | `200` con `totalProducts`, `lowStockCount`, `lowStockProducts`, `inventoryValue` y `todayMovementsCount` sin caché | `200` (`totalProducts: 16`, `lowStockCount: 4`, `inventoryValue: 554.3`, `todayMovementsCount: 3`) | Ninguna |

## Pruebas de seguridad del backend (evidencia matriz OWASP)

| Caso | Control | Resultado esperado | Resultado obtenido | Corrección |
| --- | --- | --- | --- | --- |
| `GET /api/products?search=' OR 1=1 --` con sesión | SEG-04 (Inyección) | `200` con 0 resultados y sin error SQL | `200` `{"data":[],"total":0,"page":1,"totalPages":0}` | Ninguna |
| `POST /api/products` con encabezado `Origin: http://evil.com` | SEG-07 (CSRF) | `403` `"Cross-site request blocked"` | `403` `{"error":"Cross-site request blocked"}` | Ninguna |
| `POST /api/auth/login` con contraseña incorrecta (`admin@stockfacil.com`) y con email inexistente (`nobody@stockfacil.com`) | SEG-02 (Autenticación) | Ambos responden `401` con el mismo mensaje sin revelar qué correos existen | Ambos respondieron `401` `{"error":"Invalid email or password"}` | Ninguna |
| `POST /api/auth/login` con email inválido (`not-an-email`) y con cuerpo vacío | SEG-01 (Validación) | `400` rechazando la entrada | Email inválido: `400` `{"error":"Please enter a valid email and password"}`; cuerpo vacío: `400` `{"error":"Invalid request body"}` | Ninguna |
| Abrir `/` sin sesión y abrir `/admin` con sesión `EMPLOYEE` | SEG-03 (Autorización) | `/` sin sesión redirige a `/login`; `/admin` como empleado redirige a `/?denied=1` | `GET /` sin sesión: `307` `Location: /login?from=%2F`; `GET /admin` como `EMPLOYEE`: `307` `Location: /?denied=1` | Ninguna |
| Revisión de respuestas de error (SKU duplicado `409`, producto inexistente `404`, categoría con productos `409`, CSRF `403`, login `400`/`401`) | SEG-06 (Manejo de errores) | Ninguna respuesta muestra errores de Prisma, SQL ni rutas internas del servidor | Verificado (`409` `"A product with this SKU already exists"`, `404` `"Product not found"`, `409` `"Cannot delete a category that has associated products"`); 0 filtraciones de Prisma/stack/rutas | Ninguna |
| `POST /api/auth/logout` seguido de `GET /api/auth/me` | SEG-02 (Cierre de sesión) | `logout` limpia la cookie (`Max-Age=0`) y `GET /api/auth/me` responde `401` | `POST /api/auth/logout`: `200` (`Set-Cookie: stockfacil_session=; Max-Age=0; HttpOnly; SameSite=strict`); `GET /api/auth/me`: `401` `{"error":"Authentication required"}` | Ninguna |
