# Communication Mechanisms (Unit 3)

StockFacil uses six communication mechanisms. Each one is used where it fits the problem, instead of forcing all of them into the same feature.

| Mechanism | Used for in StockFacil | Format / transport | Location |
| --- | --- | --- | --- |
| REST API | All application data (products, categories, movements, dashboard) | JSON over HTTP | `src/app/api/*` (see `docs/backend.md`) |
| WebSocket | Real-time low stock alerts and live dashboard refresh (RF-07) | socket.io events over a persistent connection | `src/modules/realtime/`, `src/hook/useStockAlerts.ts` |
| Webhook | A supplier system notifies a delivery; stock increases automatically | JSON over HTTP POST, HMAC-SHA256 signature | `src/app/api/webhooks/supplier/route.ts` |
| GraphQL | Flexible queries where the client chooses the fields | GraphQL over HTTP | `src/app/api/graphql/route.ts` |
| gRPC | Fast, typed service-to-service stock lookups | Protocol Buffers over HTTP/2 | `src/modules/grpc/` (independent demo) |
| SOAP | Integration with legacy systems that require a formal contract | XML envelopes over HTTP, WSDL contract | `src/modules/soap/` (independent demo) |

## Environment variables

Copy these from `.env.example` into `.env`:

| Variable | Purpose |
| --- | --- |
| `WEBHOOK_SECRET` | Shared secret used to sign and verify webhook calls |
| `REALTIME_URL` | Address the API uses to publish events to the real-time server |
| `NEXT_PUBLIC_REALTIME_URL` | Address the browser uses to connect to the real-time server |
| `REALTIME_SECRET` | Protects the real-time server's `/emit` endpoint |
| `APP_ORIGIN` | Origin allowed by the real-time server (CORS) and used by the webhook test |

## How to run everything

Each command in its own terminal:

```
npm run dev            # Next.js app: REST, GraphQL and webhook (http://localhost:3000)
npm run realtime       # WebSocket server (http://localhost:4001)
npm run grpc:server    # gRPC server (localhost:50051)
npm run soap:server    # SOAP server (http://localhost:8001/wsdl)
```

Clients and tests:

```
npm run webhook:test [sku] [quantity]   # signed and unsigned webhook calls
npm run grpc:client [sku]               # GetStock and ListLowStock
npm run soap:client [sku]               # GetProductPrice, prints the XML envelopes
```

## 1. WebSocket: real-time stock alerts (RF-07)

**Why WebSocket:** a low stock warning must reach every open dashboard the moment it happens. With plain HTTP the browser would have to ask the server again and again (polling). A WebSocket keeps one connection open, so the server pushes the event instantly.

**Flow:**

1. A user registers a movement (`POST /api/movements`) or a supplier webhook adds stock.
2. After the database transaction, the API calls `notifyStockChange()` (`src/modules/realtime/notify.ts`), which sends `POST /emit` to the real-time server with the `x-realtime-secret` header.
3. The real-time server (`src/modules/realtime/server.ts`) broadcasts:
   - `stock:updated` for every change, and
   - `stock:low` when the stock falls below `minStock`.
4. In the browser, `useStockAlerts()` receives the events. `stock:updated` invalidates the TanStack Query caches (`dashboard`, `products`, `movements`), so the screens refresh without reloading. `stock:low` shows a dismissible alert at the top of the dashboard (`StockAlertBanner`).

**Design decisions:**

- The real-time server is a separate process, because Next.js route handlers do not keep long-lived socket connections.
- If the real-time server is down, the movement is still saved: the notification error is only logged (timeout 1.5 s). The dashboard shows "Live updates off".
- `/emit` only accepts the two known events and requires the shared secret (compared with `timingSafeEqual`), so nobody else can push fake alerts.
- CORS on the socket server only allows `APP_ORIGIN`.

**Limitation:** socket connections are not authenticated; any page on the allowed origin can listen. The events only contain product names and stock levels, which every signed-in user can already see.

## 2. Webhook: supplier deliveries

**Why a webhook:** the event (a delivery) happens in an external system. Instead of StockFacil asking the supplier for news, the supplier calls StockFacil when it happens.

**Endpoint:** `POST /api/webhooks/supplier`

```json
{ "sku": "BEV-003", "quantity": 12, "reference": "PO-1042" }
```

Header: `x-signature: sha256=<HMAC-SHA256 of the raw body with WEBHOOK_SECRET>`

**Validation (in this order):**

1. The raw body is read as text and its HMAC-SHA256 is compared with `x-signature` using `timingSafeEqual`. Wrong or missing signature → `401 Invalid signature`.
2. The JSON is validated with Zod (sku, positive integer quantity, reference). Invalid → `400`.
3. In one `prisma.$transaction`, the product stock increases and an `IN` movement is created with the reason `Supplier delivery <reference> (webhook)`, registered under the first administrator. Unknown SKU → `404`.
4. The change is published to the real-time server, so open dashboards refresh.

`/api/webhooks` is public in `src/proxy.ts` (an external system has no session cookie) and is excluded from the CSRF origin check; the signature replaces both.

## 3. GraphQL

**Why GraphQL:** the client decides exactly which fields it needs in one request (for example only `name` and `stock`), instead of receiving the fixed shape of a REST endpoint.

**Endpoint:** `/api/graphql` (graphql-yoga). Opening it in the browser while signed in shows GraphiQL.

```graphql
query {
  products(search: "milk", limit: 5) {
    sku
    name
    stock
    lowStock
    category { name }
  }
}

mutation {
  createCategory(name: "Frozen", description: "Frozen food") {
    id
    name
  }
}
```

**Security:** the proxy requires a session for `/api/graphql`. The mutation checks the role in the resolver: an EMPLOYEE gets the error `FORBIDDEN`. Input is validated with the same Zod schema as the REST API, and unexpected errors are masked (`maskedErrors: true`).

## 4. gRPC (independent demo)

**Why gRPC:** for communication between internal services, gRPC sends compact binary messages (Protocol Buffers) over HTTP/2, and both sides share a typed contract, so mistakes in field names or types are caught early.

**Contract:** `src/modules/grpc/inventory.proto`

- `service InventoryService` with two methods: `GetStock(GetStockRequest) returns (StockReply)` and `ListLowStock(ListLowStockRequest) returns (LowStockReply)`.
- Each field has a number (`sku = 1`, `name = 2`, ...). The numbers, not the names, identify fields on the wire, which keeps the messages small and lets the contract evolve.
- `repeated StockReply products` is a list.

**Two independent processes:** `server.ts` (port 50051, reads the database with Prisma) and `client.ts`. The client prints the stock of one SKU and a table of low stock products. An unknown SKU returns the gRPC status `NOT_FOUND`.

**Limitation:** the demo uses insecure (plain-text) credentials on localhost; production would use TLS.

## 5. SOAP (independent demo)

**Why SOAP:** many older enterprise systems (accounting, ERPs, government services) only integrate through SOAP, which requires a strict XML contract (WSDL).

**Contract:** `src/modules/soap/inventory.wsdl`, published at `http://localhost:8001/wsdl?wsdl`. Its five parts:

| WSDL part | In StockFacil | Meaning |
| --- | --- | --- |
| `types` | `GetProductPriceRequest` (sku) and `GetProductPriceResponse` (found, sku, name, price, currency) | XML Schema of the data exchanged |
| `message` | `GetProductPriceInput`, `GetProductPriceOutput` | Input and output of the operation |
| `portType` | `InventoryPortType` with the operation `GetProductPrice` | Abstract interface: which operations exist |
| `binding` | `InventoryBinding`: SOAP over HTTP, `document/literal` | How the interface travels on the network |
| `service` | `InventoryService` at `http://localhost:8001/wsdl` | Where the endpoint is |

The client (`client.ts`) builds its methods from the WSDL and prints the XML request and response envelopes, which makes the protocol visible during the demo. An unknown SKU returns `found = false`.

## Security summary (for the OWASP matrix)

| Control | Implementation |
| --- | --- |
| SEG-01 Input validation | Zod in the webhook and the GraphQL mutation; SKU required in gRPC and SOAP |
| SEG-02/03 Authentication and authorization | Webhook: HMAC signature; GraphQL: session required by the proxy and ADMIN role in the mutation; `/emit`: shared secret |
| SEG-05 Secrets | `WEBHOOK_SECRET` and `REALTIME_SECRET` only in `.env` |
| SEG-06 Error handling | Generic `Unexpected error` responses; GraphQL masked errors; gRPC `INTERNAL` status without details |
| SEG-07 CORS | Socket server only allows `APP_ORIGIN`; webhook excluded from the CSRF check because it is signed |

## Test cases

| Case | Expected result |
| --- | --- |
| `npm run webhook:test BEV-003 12` (valid signature) | `201`, `newStock` increased by 12, new `IN` movement visible in `/movements` |
| Same script, wrong signature | `401 {"error":"Invalid signature"}`, stock unchanged |
| Webhook with unknown SKU | `404 {"error":"Product not found"}` |
| Dashboard open + `npm run realtime` running | "Live updates on" indicator |
| Register an `OUT` movement that leaves a product below its minimum | Low stock alert appears on the dashboard without reloading; cards refresh |
| Stop `npm run realtime` and register a movement | Movement saved (`201`); dashboard shows "Live updates off" |
| GraphQL `products` query as EMPLOYEE | List of products with the requested fields |
| GraphQL `createCategory` as EMPLOYEE | Error `Forbidden: only administrators can create categories` |
| GraphQL `createCategory` as ADMIN | New category returned; visible in `/categories` |
| `npm run grpc:client BEV-001` | Stock reply for BEV-001 and a table of low stock products |
| `npm run grpc:client XXX-999` | `NOT_FOUND: Product XXX-999 not found` |
| `npm run soap:client DAI-002` | XML envelopes printed; `found: true` with name and price |
| Open `http://localhost:8001/wsdl?wsdl` | The WSDL contract is served |
