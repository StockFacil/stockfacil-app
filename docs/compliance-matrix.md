# Compliance Matrix

Each requirement of the assignment, how it was implemented, where it is in the code and the evidence that verifies it.

Status: **Done** = implemented and verified; **Done (to verify)** = implemented, manual test pending; **Pending** = not implemented yet.

## 1. Functional requirements

| Code | Requirement | Implementation | Code location | Evidence | Status |
| --- | --- | --- | --- | --- | --- |
| RF-01 | Authentication | Login and logout with bcrypt hashes and a signed httpOnly session cookie (8 h) | `src/app/login/page.tsx`, `src/app/api/auth/*`, `src/utils/session.ts`, `src/proxy.ts` | `docs/pruebas.md`: wrong password and unknown email → identical 401; `/api/auth/me` after logout → 401 | Done |
| RF-02 | Authorization (2 roles) | ADMIN and EMPLOYEE; role rules in the proxy and `requireRole()` in every handler | `src/proxy.ts`, `src/utils/auth.ts`, `prisma/schema.prisma` (enum Role) | EMPLOYEE `POST /api/products` → 403; `/admin` as EMPLOYEE → redirect | Done |
| RF-03 | CRUD of 3 related entities | Categories → Products → Movements (+ User) | `src/app/api/{categories,products,movements}/`, `src/app/{categories,products,movements}/` | `docs/pruebas.md`: create, read, update and delete cases for products and categories; IN, OUT and ADJUSTMENT movements | Done |
| RF-04 | Forms with validation | Zod schemas shared by API and forms; error and success messages | `src/model/*.ts`, `src/components/forms/*`, `src/components/movements/MovementForm.tsx` | Invalid price → 400 "Price must be greater than 0"; OUT greater than stock → message on the form | Done |
| RF-05 | Search, filters, pagination | `search`, `categoryId`, `lowStock`, `page`, `limit` on the API; Zustand store for filters | `src/app/api/products/route.ts`, `src/hook/useInventoryStore.ts`, `src/components/products/*` | `lowStock=true` → 4 products; `categoryId=1&limit=2` → 2 of 4, 2 pages | Done |
| RF-06 | Dashboard | Total products, low stock, inventory value, movements today | `src/app/api/dashboard/route.ts`, `src/components/Dashboard.tsx` | Dashboard updated after registering a movement (Movements today: 1, Low stock: 3) | Done |
| RF-07 | APIs and event notification | REST API + WebSocket events `stock:low` / `stock:updated` | `src/app/api/*`, `src/modules/realtime/`, `src/hook/useStockAlerts.ts`, `src/components/realtime/StockAlertBanner.tsx` | Verified: "Live updates on" and low stock alert shown on the dashboard without reloading after an OUT movement | Done |
| RF-08 | Responsive | Mobile-first header with hamburger menu; responsive grids and scrollable tables | `src/components/AppHeader.tsx`, `src/components/layout/MobileNav.tsx`, `src/components/**` | `docs/ui-ux.md` tests (viewport below 768 px) | Done (to verify) |
| RF-09 | Real persistence | SQLite database with Prisma migrations and seed | `prisma/schema.prisma`, `prisma/migrations/`, `prisma/seed.ts`, `src/utils/prisma.ts` | `npx prisma migrate dev` + seed: 2 users, 4 categories, 15 products | Done |
| RF-10 | Error handling | Controlled API errors; "Could not connect" on network failures; error and 404 pages | `src/api/client.ts`, `src/app/error.tsx`, `src/app/not-found.tsx`, every `route.ts` | Unknown route → custom 404; forced error → "Something went wrong" with "Try again" | Done |

## 2. Unit 1 — React ecosystem tools

| Technology | Requirement | Implementation | Code location | Status |
| --- | --- | --- | --- | --- |
| TanStack Query | 2 queries, 1 mutation, loading/error, cache invalidation | 5 queries, 4+ mutations; `invalidateQueries` after each mutation and on real-time events | `src/hook/use*.ts`, `src/config/QueryProvider.tsx` | Done |
| Tailwind CSS | Substantial utility and responsive usage | All screens styled with Tailwind 4 | `src/app/**`, `src/components/**` | Done |
| Zustand | Global store shared by several components | `useInventoryStore` used by search, category filter, low stock toggle and table | `src/hook/useInventoryStore.ts` | Done |
| React Hook Form | At least 2 forms with validation | Product and category forms with `zodResolver` | `src/components/forms/ProductForm.tsx`, `src/components/forms/CategoryForm.tsx` | Done |
| Formik | 1 form + comparison with React Hook Form | Movement form with Yup; comparison table in `docs/ui-ux.md` | `src/components/forms/FormikMovementForm.tsx`, `/demo/formik` | Done |
| Chakra UI | Small component demo | Dashboard data with Chakra components | `src/app/demo/chakra/page.tsx` | Done |
| Material UI | Demo screen and customization review | Product table with custom theme; evaluation in `docs/ui-ux.md` | `src/app/demo/mui/page.tsx` | Done |

## 3. Unit 2 — Architecture and rendering

| Strategy | Implementation | Code location | Evidence | Status |
| --- | --- | --- | --- | --- |
| SSR | Product detail read from the database on every request (`await connection()`) | `src/app/products/[id]/page.tsx` | Server render time changes on every reload | Done |
| SSG | About page generated at build (`"use cache"` + `cacheLife("max")`) | `src/app/about/page.tsx` | Marked as static in `npm run build` | Done |
| ISR | Catalog regenerated every 60 s (`cacheLife({ revalidate: 60 })`) | `src/app/catalog/page.tsx` | Catalog kept the old stock until 60 s passed | Done |
| CSR | Movements screen fetching from the browser | `src/app/movements/page.tsx` | Requests to `/api/movements` from the browser | Done |
| Jamstack | Prebuilt page + public API, deployable separately | `src/app/catalog/jamstack/page.tsx`, `src/app/api/public/catalog/route.ts` | Works without a session in incognito | Done |
| App Router vs Pages Router | Same product detail in both routers | `src/pages/legacy/products/[id].tsx` | Comparison table in `docs/rendering.md` | Done |

## 4. Unit 3 — Communication mechanisms

| Technology | Implementation | Code location | Evidence | Status |
| --- | --- | --- | --- | --- |
| REST API | Endpoints for products, categories, movements, dashboard and auth | `src/app/api/*` | `docs/backend.md`, Postman collection, `docs/pruebas.md` | Done |
| WebSocket | socket.io server; `stock:low` and `stock:updated` events | `src/modules/realtime/server.ts`, `src/modules/realtime/notify.ts` | Live alert on the dashboard | Done (to verify) |
| Webhook | Supplier delivery endpoint with HMAC-SHA256 signature validation | `src/app/api/webhooks/supplier/route.ts`, `src/modules/webhook/send-test.ts` | Valid signature → 201 and stock increases; wrong signature → 401 | Done (to verify) |
| GraphQL | Query `products` and mutation `createCategory` (ADMIN only) | `src/app/api/graphql/route.ts` | GraphiQL at `/api/graphql` | Done (to verify) |
| gRPC | `InventoryService` with Protocol Buffers; separate server and client | `src/modules/grpc/` | `npm run grpc:client` output | Done (to verify) |
| SOAP | `GetProductPrice` operation with WSDL contract; server and client | `src/modules/soap/` | `npm run soap:client` prints the XML envelopes | Done (to verify) |

## 5. Unit 4 — OWASP security

| Control | Implementation | Code location | Evidence | Status |
| --- | --- | --- | --- | --- |
| SEG-01 Input validation | Zod on the server in every route, webhook and GraphQL mutation | `src/model/`, `src/app/api/**/route.ts` | Invalid inputs → 400 | Done |
| SEG-02 Authentication | bcrypt, signed 8 h session, httpOnly cookie, generic error message | `src/utils/session.ts`, `src/app/api/auth/` | Identical 401 for wrong email or password | Done |
| SEG-03 Authorization | Proxy role rules + `requireRole()`; userId from the session | `src/proxy.ts`, `src/utils/auth.ts` | EMPLOYEE write → 403 | Done |
| SEG-04 Injection | Prisma parameterized queries only | `src/utils/prisma.ts`, all routes | `search=' OR 1=1 --` → 0 results | Done |
| SEG-05 Data protection | Secrets only in `.env`; `.env` and database ignored by Git | `.env.example`, `.gitignore` | No `.env` or `.db` in the repository history | Done |
| SEG-06 Error handling | Generic messages; details only in server logs | all `route.ts` | No Prisma text or stack traces in responses | Done |
| SEG-07 Browser/API | httpOnly + sameSite=strict cookie; Origin check (CSRF); same-origin API; CORS limited on the socket server | `src/proxy.ts`, `src/modules/realtime/server.ts` | `Origin: http://evil.com` → 403 | Done |
| SEG-08 Dependencies | npm advisories reviewed at install; no forced breaking upgrades; install scripts approved only for known packages | `package.json`, `package-lock.json` | 7 high-severity advisories reported at install | Done |

Full matrix with OWASP Top 10 mapping: `docs/matriz-owasp.md`.

## 6. Unit 5 — UI/UX trends

| Approach | Implementation | Code location | Status |
| --- | --- | --- | --- |
| Responsive and adaptive | Responsive grids, forms and scrollable tables | `src/components/**` | Done |
| Mobile-first | Hamburger menu below `md` | `src/components/layout/MobileNav.tsx` | Done |
| Minimalism and functional design | Clear hierarchy, consistent headers and cards | `src/components/AppHeader.tsx`, `src/components/Dashboard.tsx` | Done |
| Dark mode with persistence | Toggle with `next-themes`, saved in localStorage | `src/config/ThemeProvider.tsx`, `src/components/layout/ThemeToggle.tsx`, `src/app/globals.css` | Done |
| Microinteractions | Button spinners, toasts, delete confirmation, live update indicator | `src/components/ui/*`, `src/components/**` | Done |
| Accessibility | Labels, `aria-invalid`/`aria-describedby`, `aria-live`, keyboard focus | `src/components/ui/Field.tsx`, `src/components/layout/MobileNav.tsx` | Done |
| Design system | Reusable components and brand tokens; catalog page | `src/components/ui/`, `src/app/globals.css`, `/design-system` | Done |
| AI-assisted interface | Rule-based product description generator with documented limitations | `src/modules/ai/describeProduct.ts`, `ProductForm.tsx` | Done (prototype) |

## 7. Deliverables

| # | Deliverable | Location | Status |
| --- | --- | --- | --- |
| 1 | Repository with commit history, README and `.env.example` without real credentials | GitHub `StockFacil/stockfacil-app` | Done |
| 2 | Working application with reproducible local instructions | `README.md` | Done |
| 3 | Technical report | `Technical_Report_StockFacil.docx` | Done |
| 4 | Compliance matrix | This file | Done |
| 5 | Test evidence: cases, results, incidents and corrective measures | `docs/pruebas.md`, `docs/communication.md`, `docs/ui-ux.md`, technical report section 16 | Done |
| 6 | Group presentation and live demo | — | Pending |
