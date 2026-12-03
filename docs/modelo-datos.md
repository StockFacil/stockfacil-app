# Modelo de Datos

Responsable: Ney  
Fuente de verdad: `prisma/schema.prisma`

## Diagrama Entidad-Relación

```mermaid
erDiagram
    CATEGORY ||--o{ PRODUCT : "contiene"
    PRODUCT ||--o{ MOVEMENT : "registra"
    USER ||--o{ MOVEMENT : "realiza"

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

### Relaciones principales

- **1 Categoría → N Productos**: cada producto pertenece obligatoriamente a una categoría (`Product.categoryId` referencia a `Category.id`).
- **1 Producto → N Movimientos**: un producto acumula múltiples movimientos de entrada, salida o ajuste (`Movement.productId` referencia a `Product.id`).
- **1 Usuario → N Movimientos**: cada movimiento queda auditado con el usuario autenticado que lo registró (`Movement.userId` referencia a `User.id`).

### Enumeraciones

- **`Role`**: `ADMIN` (acceso total, incluido CRUD de productos y categorías) y `EMPLOYEE` (lectura y registro de movimientos).
- **`MovementType`**: `IN` (entrada que suma stock), `OUT` (salida que resta stock) y `ADJUSTMENT` (ajuste directo que fija el stock).

---

## Diccionario de entidades

### `User`

| Campo | Tipo | Restricciones | Para qué sirve |
| --- | --- | --- | --- |
| `id` | `Int` | `@id`, `@default(autoincrement())` | Identificador único del usuario |
| `name` | `String` | Obligatorio | Nombre visible del usuario en la aplicación y en auditoría |
| `email` | `String` | `@unique`, obligatorio | Correo electrónico usado para iniciar sesión |
| `passwordHash` | `String` | Obligatorio | Contraseña encriptada con `bcryptjs` (nunca se almacena en texto plano) |
| `role` | `Role` | `@default(EMPLOYEE)` | Rol para control de acceso (`ADMIN` o `EMPLOYEE`) |
| `createdAt` | `DateTime` | `@default(now())` | Fecha y hora de creación de la cuenta |
| `movements` | `Movement[]` | Relación inversa | Historial de movimientos registrados por el usuario |

### `Category`

| Campo | Tipo | Restricciones | Para qué sirve |
| --- | --- | --- | --- |
| `id` | `Int` | `@id`, `@default(autoincrement())` | Identificador único de la categoría |
| `name` | `String` | `@unique`, obligatorio | Nombre único de la categoría |
| `description` | `String?` | Opcional (`null`) | Descripción breve del tipo de productos que agrupa |
| `createdAt` | `DateTime` | `@default(now())` | Fecha y hora de creación de la categoría |
| `products` | `Product[]` | Relación inversa | Lista de productos asociados a la categoría |

### `Product`

| Campo | Tipo | Restricciones | Para qué sirve |
| --- | --- | --- | --- |
| `id` | `Int` | `@id`, `@default(autoincrement())` | Identificador único del producto |
| `sku` | `String` | `@unique`, obligatorio | Código SKU único para identificar el artículo en inventario |
| `name` | `String` | Obligatorio | Nombre comercial del producto |
| `description` | `String?` | Opcional (`null`) | Detalle adicional del producto |
| `price` | `Float` | Obligatorio (`> 0` en validación Zod) | Precio unitario usado para calcular el valor del inventario |
| `stock` | `Int` | `@default(0)` | Existencia actual disponible en inventario |
| `minStock` | `Int` | `@default(5)` | Umbral mínimo para generar alertas de stock bajo (`stock < minStock`) |
| `categoryId` | `Int` | FK a `Category.id`, `@@index([categoryId])` | Categoría a la que pertenece el producto (indexada para filtrar rápido) |
| `createdAt` | `DateTime` | `@default(now())` | Fecha y hora de alta del producto |
| `updatedAt` | `DateTime` | `@updatedAt` | Fecha y hora de la última modificación |
| `movements` | `Movement[]` | Relación inversa | Historial de entradas, salidas y ajustes del producto |

### `Movement`

| Campo | Tipo | Restricciones | Para qué sirve |
| --- | --- | --- | --- |
| `id` | `Int` | `@id`, `@default(autoincrement())` | Identificador único del movimiento |
| `type` | `MovementType` | Obligatorio (`IN`, `OUT`, `ADJUSTMENT`) | Tipo de operación aplicada al stock |
| `quantity` | `Int` | Obligatorio (`> 0` en `IN`/`OUT`, `>= 0` en `ADJUSTMENT`) | Cantidad sumada, restada o valor final fijado |
| `reason` | `String?` | Opcional (`null`) | Motivo o nota del movimiento (ej. compra, venta, conteo físico) |
| `productId` | `Int` | FK a `Product.id` (`onDelete: Cascade`), `@@index([productId])` | Producto afectado por el movimiento |
| `userId` | `Int` | FK a `User.id` | Usuario autenticado que registró el movimiento (tomado de la sesión) |
| `createdAt` | `DateTime` | `@default(now())` | Fecha y hora exacta del movimiento (usada en métricas diarias del dashboard) |

---

## Decisiones de diseño

1. **¿Por qué SQLite con Prisma 6?**
   - Prisma 6 (`^6.19.3`) ofrece soporte nativo y estable para SQLite, mientras que Prisma 8 dejó de soportar SQLite.
   - SQLite almacena toda la base de datos en un único archivo local (`prisma/dev.db`), lo que elimina la necesidad de levantar un servidor externo de base de datos, facilita que todo el equipo ejecute `npx prisma migrate dev` y `npx prisma db seed` en segundos y garantiza un entorno reproducible para pruebas.
   - Además, Prisma parametriza automáticamente todas las consultas, previniendo inyección SQL (SEG-04).

2. **¿Por qué el stock se actualiza dentro de una transacción (`prisma.$transaction`)?**
   - Registrar un movimiento implica tres pasos inseparables: leer el stock actual del producto, validar que una salida (`OUT`) no deje el stock negativo y ejecutar tanto `product.update` como `movement.create`.
   - Envolver todo en `prisma.$transaction` garantiza **atomicidad**: si cualquier paso falla, se revierte toda la operación y nunca queda un movimiento guardado sin actualizar el stock (ni viceversa).

3. **¿Por qué `onDelete: Cascade` en `Movement`?**
   - En `Movement.product` se configuró `onDelete: Cascade` para que, cuando un `ADMIN` elimina un producto de prueba o descontinuado, sus movimientos históricos se eliminen automáticamente junto con él y no queden registros huérfanos que rompan la integridad referencial.

4. **¿Por qué se bloquea borrar una categoría que tiene productos?**
   - A diferencia de los movimientos, los productos son el activo principal del inventario. Borrar en cascada una categoría podría destruir decenas de productos por error.
   - Por ello, `DELETE /api/categories/:id` verifica `_count.products` y responde `409 Conflict` con un mensaje claro si todavía existen productos asociados, obligando a reasignarlos o eliminarlos antes de borrar la categoría.
