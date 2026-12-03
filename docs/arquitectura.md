# System Architecture

Owner: Ney

## Architecture Diagram

```mermaid
flowchart TD
    Browser["Browser / HTTP Client"] --> Proxy["src/proxy.ts (Session, Roles, CSRF)"]

    Proxy --> Pages["App Router Pages (src/app/)"]
    Proxy --> ApiRoutes["REST API Route Handlers (src/app/api/)"]

    Pages --> ApiRoutes
    ApiRoutes --> Validation["Zod Validation (src/model/)"]
    ApiRoutes --> AuthHelper["requireRole() (src/utils/auth.ts)"]
    Validation --> PrismaClient["Singleton Prisma Client (src/utils/prisma.ts)"]
    AuthHelper --> PrismaClient
    PrismaClient --> SQLite[("SQLite (prisma/dev.db)")]

    subgraph Protocols["Integration Modules (Christopher)"]
        WS["WebSocket (Socket.IO)"]
        GRPC["gRPC (@grpc/grpc-js)"]
        SOAP["SOAP (soap)"]
        GQL["GraphQL (graphql-yoga)"]
        WH["Webhooks (/api/webhooks)"]
    end

    Browser -. "Real-time / External APIs" .-> Protocols
    Protocols -. "Shared data layer" .-> PrismaClient
```

### Request Flow

1. **Browser / HTTP Client**: sends requests to Next.js pages or `/api/*` endpoints carrying the `httpOnly` `stockfacil_session` cookie.
2. **`src/proxy.ts`**: runs before every matched request (Next.js 16 replacement for `middleware.ts`). Validates the `Origin` header against CSRF on unsafe HTTP methods, verifies the HMAC-SHA256 session cookie signature, redirects anonymous users to `/login` (or returns `401` on `/api/*`), and blocks `EMPLOYEE` write requests on `/api/products`, `/api/categories`, and `/api/users` with `403`.
3. **App Router Pages & Route Handlers**: pages render the UI while handlers under `src/app/api/` apply defense-in-depth with `requireRole()`, validate payloads using shared Zod schemas from `src/model/`, and catch unexpected failures with `try/catch` without leaking internal details.
4. **Data Access**: all database operations go exclusively through the singleton `prisma` instance in `src/utils/prisma.ts`, connected to `prisma/dev.db` (SQLite).
5. **Integration Modules (Christopher)**: dedicated layer for additional protocols (WebSocket, gRPC, SOAP, GraphQL, and Webhooks).

---

## Directory Structure of `src/`

| Path | Contents | Owner |
| --- | --- | --- |
| `src/proxy.ts` | Global route protection, session verification, role rules, and CSRF guard (SEG-03, SEG-07) | Daniel |
| `src/app/` | Next.js App Router pages (`layout.tsx`, `page.tsx`, `login/page.tsx`) and global styles | Daniel / Karina |
| `src/app/api/auth/` | Authentication endpoints (`login`, `logout`, `me`) | Daniel |
| `src/app/api/products/` | Products CRUD, search, filters, and pagination (RF-05) | Ney |
| `src/app/api/categories/` | Categories CRUD with `409` conflict guard when products exist | Ney |
| `src/app/api/movements/` | Movement history and transactional stock updates (`IN`, `OUT`, `ADJUSTMENT`) | Ney |
| `src/app/api/dashboard/` | Live inventory metrics for the main dashboard (RF-06) | Ney |
| `src/model/` | Shared Zod schemas (`product.ts`, `category.ts`, `movement.ts`) reused by backend handlers and frontend forms | Ney / Juan |
| `src/utils/` | Shared utilities: `prisma.ts` (singleton client), `auth.ts` (`requireRole`, `getSession`), `session.ts` (HMAC-SHA256 tokens) | Daniel |
| `src/components/` | Reusable UI components (e.g., `LogoutButton.tsx`, forms, and tables) | Karina / Juan / Daniel |
| `src/modules/` | Protocol and integration modules (WebSocket, gRPC, SOAP, GraphQL, Webhooks) | Christopher |
| `src/api/` | Frontend API client wrappers and adapters | Karina / Juan |
| `src/hook/` | Custom React hooks (state, TanStack Query hooks) | Karina / Juan |
| `src/config/` | Shared application configuration and constants | Team |
| `src/styles/` | Auxiliary stylesheets and theme definitions | Karina |
| `src/asset/` | Internal static assets (images, icons) | Karina |
| `src/test/` | Test utilities and automated test suites | Team |
| `src/storybook/` | UI component Storybook configuration and stories | Karina / Juan |
| `src/pages/` | Reserved for legacy compatibility if needed by a module | Team |
| `src/generated/prisma/` | Auto-generated Prisma Client (`npx prisma generate`, gitignored) | Generated |

---

## Technologies Used

| Technology | Version | Purpose in the Project |
| --- | --- | --- |
| **Next.js (App Router + Turbopack)** | `16.5.0` | Full-stack framework for React views, REST Route Handlers, and `src/proxy.ts` |
| **React** | `19.3.1` | Component-based user interface rendering |
| **TypeScript** | `5` | End-to-end static typing across frontend, backend, and data models |
| **Prisma ORM + SQLite** | `6.19.3` | Data modeling, migrations, parameterized queries, and atomic transactions |
| **Zod** | `4.6.7` | Server-side schema validation (SEG-01) and client-side form reuse |
| **bcryptjs** | `3.0.3` | Secure password hashing for user accounts (SEG-02) |
| **Web Crypto API (HMAC-SHA256)** | Native | Signing and verifying session cookies in both Route Handlers and `proxy.ts` |
| **Tailwind CSS** | `4.3.3` | Fast, consistent utility-first styling |
| **Chakra UI / MUI** | `3.38.0` / `9.6.0` | Accessible UI component libraries |
| **TanStack Query** | `5.108.4` | Server-state caching, pagination, and API synchronization |
| **Zustand** | `5.1.0` | Lightweight global client state management |
| **React Hook Form / Formik** | `7.92.0` / `2.4.9` | Form state management integrated with validation schemas |
| **Socket.IO** | `4.8.4` | Real-time bidirectional communication via WebSockets |
| **GraphQL Yoga + GraphQL** | `6.1.1` / `17.1.0` | GraphQL server for flexible data queries |
| **gRPC (`@grpc/grpc-js`)** | `1.14.7` | High-performance RPC communication |
| **SOAP (`soap`)** | `1.14.2` | Integration with SOAP/XML-based services |
| **ESLint** | `10` | Static code analysis and code quality enforcement |
