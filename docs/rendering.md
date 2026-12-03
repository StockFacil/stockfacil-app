# Rendering strategies

Owner: Karina
Branch: `feature/frontend-rendering`

The project uses **Next.js 16 with the App Router** and **Cache Components** enabled (`cacheComponents: true` in `next.config.ts`). With Cache Components:

- Every server component that reads cookies, the session or the database goes inside `<Suspense>`.
- Cached content (SSG and ISR) is defined with `"use cache"` and `cacheLife(...)`. `export const revalidate` is not used.
- Cookies and the session cannot be read inside `"use cache"`, so `/about` and `/catalog` are public pages.

## Summary by page

| Page | Strategy | Where it runs | When it is generated | How it updates | File |
| --- | --- | --- | --- | --- | --- |
| `/products/[id]` | **SSR** | Server | On every request | Always shows the current database data | `src/app/products/[id]/page.tsx` |
| `/about` | **SSG** | Server, only during the build | Once, at `npm run build` | Does not change until the next build | `src/app/about/page.tsx` |
| `/catalog` | **ISR** | Server | At build time, then in the background | Regenerated at most every 60 seconds | `src/app/catalog/page.tsx` |
| `/movements` | **CSR** | Browser | When the page is opened | TanStack Query refetches the API; queries are invalidated after registering a movement | `src/app/movements/page.tsx` |
| `/catalog/jamstack` | **Jamstack** | Prebuilt HTML + JavaScript in the browser | HTML at build time; data when the page is opened | Data is fetched from `GET /api/public/catalog` on every visit | `src/app/catalog/jamstack/page.tsx` |
| `/legacy/products/[id]` | **SSR with Pages Router** | Server (`getServerSideProps`) | On every request | Always shows the current data | `src/pages/legacy/products/[id].tsx` |
| `/`, `/products`, `/categories` | Server header + client data | Server (session) + browser (data) | Header per request; data when the page is opened | TanStack Query + invalidation after every mutation | `src/app/page.tsx`, `src/app/products/page.tsx`, `src/app/categories/page.tsx` |

## SSR: `/products/[id]`

The product detail is read from the database **on every request**. `await connection()` tells Next.js not to prerender the page, and the component that reads the database is wrapped in `<Suspense>`.

```tsx
async function ProductDetail({ params }: { params: Promise<{ id: string }> }) {
  await connection();               // render at request time
  const { id } = await params;      // params is a Promise in Next.js 16
  const product = await prisma.product.findUnique({ where: { id: Number(id) } });
  if (!product) notFound();
  // ...
}
```

**How to verify:** the page footer shows "rendered on the server at …". The time changes on every reload.

![SSR App Router](img/ssr-app-router.png)

## SSG: `/about`

An informational page with no dynamic data. With `"use cache"` and `cacheLife("max")` it is generated **once at build time** and served the same to everyone.

```tsx
export default async function AboutPage() {
  "use cache";
  cacheLife("max");
  // ...
}
```

**How to verify:** the "page generated at …" time does not change when the page is reloaded.

![SSG About](img/ssg-about.png)

## ISR: `/catalog`

Public product catalog. It is static, but it is **regenerated in the background at most every 60 seconds**, so price and stock changes show up without a new build. The cached part lives in a separate component wrapped in `<Suspense>`.

```tsx
async function CatalogContent() {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  const products = await prisma.product.findMany({ include: { category: true } });
  // ...
}
```

**How to verify:**
1. Open `/catalog`: Bleach 1 L has a stock of 13.
2. Register an IN movement of 5 in `/movements`. In the database the stock becomes 18.
3. Reload `/catalog`: it still shows 13 and the same time, because the page is cached.
4. After 60 seconds, reload: it shows 18 and a new time, because the page was regenerated.

| Before (cached) | After 60 s (regenerated) |
| --- | --- |
| ![ISR before](img/isr-before.png) | ![ISR after](img/isr-after.png) |

## CSR: `/movements`

The whole page is a client component (`"use client"`). The server only sends the JavaScript, and the data is fetched **from the browser** with TanStack Query (`useMovements`). The header, which reads the session on the server, lives in `src/app/movements/layout.tsx`.

The form uses the `useCreateMovement` mutation. After a movement is registered, the `["products"]`, `["dashboard"]` and `["movements"]` queries are invalidated, so the history table, the product list and the dashboard update automatically.

![CSR Movements](img/csr-movements.png)

## Jamstack: `/catalog/jamstack`

**J**avaScript + **A**PIs + **M**arkup:

- **Markup:** the page has no server data, so Next.js prebuilds it as static HTML at build time.
- **JavaScript + API:** in the browser, the `PublicCatalogList` component fetches the public endpoint `GET /api/public/catalog`.

The endpoint is read-only and only exposes safe fields (name, category, price and availability). `"/api/public"` was added to `PUBLIC_PATHS` in `src/proxy.ts` so it works without a session.

**How to verify:** in an incognito window, without signing in, both `/catalog/jamstack` and `/api/public/catalog` work.

![Jamstack in incognito](img/jamstack-incognito.png)

## App Router vs Pages Router

The product detail is built both ways so they can be compared:

- App Router: `src/app/products/[id]/page.tsx` → `/products/13`
- Pages Router: `src/pages/legacy/products/[id].tsx` → `/legacy/products/13`

| Aspect | App Router | Pages Router |
| --- | --- | --- |
| Folder | `src/app/` | `src/pages/` |
| Dynamic route | `[id]/` folder with `page.tsx` | `[id].tsx` file |
| Data fetching | The component is `async` and reads the database directly | `getServerSideProps` fetches the data and passes it as `props` |
| URL parameters | `params` is a Promise: `const { id } = await params` | `context.params.id`, available immediately |
| Server components | Yes, by default | No: every component also runs on the client |
| Progressive loading | `<Suspense>` with a `fallback` (streaming) | No: the page waits until `getServerSideProps` finishes |
| Data sent to the client | Only the resulting HTML | `props` are serialized to JSON (dates must be converted to strings) |
| Layout and styles | Nested `layout.tsx` files | `_app.tsx` wraps every page (it imports `globals.css`) |
| 404 page | `notFound()` → `src/app/not-found.tsx` | `return { notFound: true }` → default Next.js 404 |
| Caching | `"use cache"` and `cacheLife` | `revalidate` in `getStaticProps` |

| App Router | Pages Router |
| --- | --- |
| ![App Router](img/ssr-app-router.png) | ![Pages Router](img/ssr-pages-router.png) |

## Error handling (RF-10)

- `src/app/error.tsx`: general error page with a "Try again" button that calls `reset()`.
- `src/app/not-found.tsx`: 404 page for unknown routes and products that do not exist.
- `src/api/client.ts`: if `fetch` fails because of the network, it shows "Could not connect, check your connection". If the backend responds with `{ error }`, that message is shown on screen.

| General error | 404 |
| --- | --- |
| ![Error](img/error.png) | ![Not found](img/not-found.png) |