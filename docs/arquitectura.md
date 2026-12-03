# Arquitectura del Sistema

Responsable: Ney

## Diagrama de arquitectura

```mermaid
flowchart TD
    Browser["Navegador / Cliente HTTP"] --> Proxy["src/proxy.ts (Sesión, Roles, CSRF)"]

    Proxy --> Pages["App Router Pages (src/app/)"]
    Proxy --> ApiRoutes["REST API Route Handlers (src/app/api/)"]

    Pages --> ApiRoutes
    ApiRoutes --> Validation["Validación Zod (src/model/)"]
    ApiRoutes --> AuthHelper["requireRole() (src/utils/auth.ts)"]
    Validation --> PrismaClient["Prisma Client único (src/utils/prisma.ts)"]
    AuthHelper --> PrismaClient
    PrismaClient --> SQLite[("SQLite (prisma/dev.db)")]

    subgraph Protocols["Módulos de Integración (Christopher)"]
        WS["WebSocket (Socket.IO)"]
        GRPC["gRPC (@grpc/grpc-js)"]
        SOAP["SOAP (soap)"]
        GQL["GraphQL (graphql-yoga)"]
        WH["Webhooks (/api/webhooks)"]
    end

    Browser -. "Tiempo real / APIs externas" .-> Protocols
    Protocols -. "Datos compartidos" .-> PrismaClient
```

### Flujo de una petición

1. **Navegador / Cliente HTTP**: envía peticiones hacia páginas de Next.js o endpoints `/api/*` adjuntando la cookie `httpOnly` `stockfacil_session`.
2. **`src/proxy.ts`**: se ejecuta antes de cada ruta (equivalente a `middleware.ts` en Next.js 16). Valida el encabezado `Origin` contra CSRF en métodos de escritura, verifica la firma HMAC-SHA256 de la cookie de sesión, redirige usuarios anónimos a `/login` (o devuelve `401` en `/api/*`) y bloquea escritura de `EMPLOYEE` en `/api/products`, `/api/categories` y `/api/users` con `403`.
3. **Páginas App Router y Route Handlers**: las vistas renderizan la interfaz y los handlers en `src/app/api/` aplican defensa en profundidad con `requireRole()`, validan entradas con esquemas Zod de `src/model/` y manejan errores con `try/catch` sin filtrar detalles internos.
4. **Acceso a datos**: todas las operaciones usan exclusivamente la instancia singleton `prisma` de `src/utils/prisma.ts`, conectada a `prisma/dev.db` (SQLite).
5. **Módulos de integración (Christopher)**: capa dedicada para protocolos adicionales (WebSocket, gRPC, SOAP, GraphQL y Webhooks).

---

## Estructura de carpetas de `src/`

| Ruta | Qué contiene | Responsable |
| --- | --- | --- |
| `src/proxy.ts` | Protección global de rutas, validación de sesión, roles y CSRF (SEG-03, SEG-07) | Daniel |
| `src/app/` | Páginas de Next.js App Router (`layout.tsx`, `page.tsx`, `login/page.tsx`) y estilos globales | Daniel / Karina |
| `src/app/api/auth/` | Endpoints de autenticación (`login`, `logout`, `me`) | Daniel |
| `src/app/api/products/` | CRUD de productos, búsqueda, filtros y paginación (RF-05) | Ney |
| `src/app/api/categories/` | CRUD de categorías con protección `409` ante productos asociados | Ney |
| `src/app/api/movements/` | Historial y registro transaccional de movimientos (`IN`, `OUT`, `ADJUSTMENT`) | Ney |
| `src/app/api/dashboard/` | Métricas en vivo del inventario para el panel principal (RF-06) | Ney |
| `src/model/` | Esquemas Zod compartidos (`product.ts`, `category.ts`, `movement.ts`) reutilizados en backend y formularios | Ney / Juan |
| `src/utils/` | Utilidades compartidas: `prisma.ts` (cliente único), `auth.ts` (`requireRole`, `getSession`), `session.ts` (tokens HMAC-SHA256) | Daniel |
| `src/components/` | Componentes reutilizables de interfaz (ej. `LogoutButton.tsx`, formularios y tablas) | Karina / Juan / Daniel |
| `src/modules/` | Módulos de protocolos e integraciones (WebSocket, gRPC, SOAP, GraphQL, Webhooks) | Christopher |
| `src/api/` | Clientes o adaptadores de consumo de API en frontend | Karina / Juan |
| `src/hook/` | Custom hooks de React (estado, consultas TanStack Query) | Karina / Juan |
| `src/config/` | Constantes y configuración compartida de la aplicación | Equipo |
| `src/styles/` | Hojas de estilo auxiliares y temas | Karina |
| `src/asset/` | Recursos estáticos internos (imágenes, íconos) | Karina |
| `src/test/` | Utilidades y pruebas automatizadas | Equipo |
| `src/storybook/` | Configuración e historias de componentes UI | Karina / Juan |
| `src/pages/` | Reservado para compatibilidad heredada si algún módulo lo requiere | Equipo |
| `src/generated/prisma/` | Cliente Prisma generado automáticamente (`npx prisma generate`, ignorado en Git) | Generado |

---

## Tecnologías utilizadas

| Tecnología | Versión | Propósito en el proyecto |
| --- | --- | --- |
| **Next.js (App Router + Turbopack)** | `16.5.0` | Framework full-stack para vistas React, Route Handlers REST y `src/proxy.ts` |
| **React** | `19.3.1` | Construcción de la interfaz de usuario basada en componentes |
| **TypeScript** | `5` | Tipado estático extremo a extremo en frontend, backend y modelos |
| **Prisma ORM + SQLite** | `6.19.3` | Modelado de datos, migraciones, consultas parametrizadas y transacciones |
| **Zod** | `4.6.7` | Validación de esquemas en servidor (SEG-01) y reutilización en formularios cliente |
| **bcryptjs** | `3.0.3` | Hashing seguro de contraseñas de usuarios (SEG-02) |
| **Web Crypto API (HMAC-SHA256)** | Nativo | Firma y verificación de cookies de sesión tanto en Route Handlers como en `proxy.ts` |
| **Tailwind CSS** | `4.3.3` | Estilos utilitarios rápidos y consistentes |
| **Chakra UI / MUI** | `3.38.0` / `9.6.0` | Librerías de componentes UI accesibles |
| **TanStack Query** | `5.108.4` | Gestión de caché, paginación y sincronización de peticiones al API |
| **Zustand** | `5.1.0` | Manejo de estado global ligero en cliente |
| **React Hook Form / Formik** | `7.92.0` / `2.4.9` | Manejo de formularios integrados con esquemas de validación |
| **Socket.IO** | `4.8.4` | Comunicación en tiempo real mediante WebSockets |
| **GraphQL Yoga + GraphQL** | `6.1.1` / `17.1.0` | Servidor GraphQL para consultas flexibles |
| **gRPC (`@grpc/grpc-js`)** | `1.14.7` | Comunicación RPC de alto rendimiento |
| **SOAP (`soap`)** | `1.14.2` | Integración con servicios basados en protocolo SOAP/XML |
| **ESLint** | `10` | Análisis estático de código y cumplimiento de buenas prácticas |
