# Communication Mechanisms

StockFacil implements five communication mechanisms for Unit 3. This document describes their purpose, endpoints, and verification flow.

## 1. gRPC

The gRPC demo exposes `InventoryService` on `localhost:50051`.

Contract: `src/modules/grpc/inventory.proto`

| Method | Request | Response |
| --- | --- | --- |
| `GetStock` | SKU | Name, stock, minimum stock, and low-stock flag |
| `ListLowStock` | Empty request | Products whose stock is below `minStock` |

Commands:

```bash
npm run grpc:server
npm run grpc:client BEV-001
npm run grpc:client UNKNOWN-SKU
```

The server is insecure because it is a local development demo. Production deployments should use TLS credentials.

## 2. SOAP

The SOAP demo exposes `InventoryService` on port `8001`.

- WSDL: `http://localhost:8001/wsdl?wsdl`
- SOAP endpoint: `http://localhost:8001/wsdl`
- Operation: `GetProductPrice`
- Request: `{ sku }`
- Response: `found`, `sku`, `name`, `price`, and `currency`

Commands:

```bash
npm run soap:server
npm run soap:client DAI-002
```

The contract is stored in `src/modules/soap/inventory.wsdl`.

## 3. Signed Supplier Webhook

The external supplier webhook is available at `POST /api/webhooks/supplier`.

The payload is:

```json
{
  "sku": "BEV-003",
  "quantity": 12,
  "reference": "PO-1042"
}
```

The sender computes HMAC-SHA256 over the exact raw JSON body with `WEBHOOK_SECRET` and sends:

```text
x-signature: sha256=<hex digest>
```

The route verifies the signature with `crypto.timingSafeEqual`, validates the payload with Zod, finds the product by SKU, creates an `IN` movement under the first `ADMIN` user, and increases the stock in a Prisma transaction.

Response results:

| Case | Status |
| --- | --- |
| Valid signed delivery | `201` |
| Missing or invalid signature | `401` |
| Invalid JSON or Zod payload | `400` |
| Unknown SKU | `404` |

Run:

```bash
npx tsx src/modules/webhook/send-test.ts
```

## 4. GraphQL

The GraphQL endpoint is available at `GET/POST /api/graphql` through `graphql-yoga`.

Schema:

```graphql
type Query {
  products(search: String): [Product!]!
}

type Mutation {
  createCategory(name: String!, description: String): Category!
}
```

Open `http://localhost:3000/api/graphql` while signed in to use GraphiQL in development.

The `products` resolver reads products through Prisma and filters by name or SKU when `search` is provided. The `createCategory` mutation reads the session through `getSession()` and returns `Forbidden` unless `session.role` is `ADMIN`.

## 5. Real-Time WebSocket / RF-07

The standalone Socket.IO server listens on port `4001`.

```bash
npm run realtime:server
```

Its internal publishing endpoint is `POST /emit`. Publishers must send `x-realtime-secret: $REALTIME_SECRET`.

```json
{
  "event": "stock:low",
  "payload": {
    "productId": 1,
    "sku": "BEV-003",
    "name": "Orange juice 1 L",
    "stock": 6,
    "minStock": 10
  }
}
```

When a movement leaves a product below `minStock`, the movements route sends this event. Socket.IO broadcasts `stock:low` to connected clients. The `useStockAlerts` hook in `src/hook/useStockAlerts.ts` listens for alerts and cleans up its listeners and socket on unmount.

## Environment Variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | SQLite database used by Prisma |
| `SESSION_SECRET` | Signs login sessions |
| `WEBHOOK_SECRET` | HMAC-SHA256 key for supplier webhook signatures |
| `REALTIME_PORT` | Optional real-time server port; defaults to `4001` |
| `REALTIME_URL` | HTTP address used by Next.js to publish `/emit` |
| `NEXT_PUBLIC_REALTIME_URL` | Browser address used by `useStockAlerts` |
| `REALTIME_SECRET` | Protects the real-time `/emit` endpoint |
| `GRPC_PORT` | Optional gRPC port; defaults to `50051` |
| `SOAP_PORT` | Optional SOAP port; defaults to `8001` |
