# StockFacil

Inventory management web application for a small store. Administrators and employees manage categories, products and stock movements, see a dashboard with low stock alerts in real time, and the system integrates with external services through REST, WebSocket, Webhook, GraphQL, gRPC and SOAP.

Group project for the Web Programming course (seventh semester), Universidad Central del Ecuador.

## Team

| Member | Responsibility |
| --- | --- |
| Daniel | Project setup, authentication, authorization, OWASP security, integration and final documentation |
| Ney | Backend REST API (CRUD), data model, architecture documentation and backend tests |
| Karina | Frontend screens, TanStack Query, Zustand and rendering strategies (SSR, SSG, ISR, CSR, Jamstack) |
| Juan | UI/UX, design system, dark mode, forms (React Hook Form, Formik), Chakra UI and Material UI demos, AI feature |
| Christopher | Communication mechanisms: WebSocket, Webhook, GraphQL, gRPC and SOAP |

## Tech stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Cache Components, Turbopack) + React 19, TypeScript 5 |
| Database | SQLite with Prisma ORM 6.19 |
| Validation | Zod 4 (shared by forms and API) |
| Authentication | Signed session cookie (HMAC-SHA256, Web Crypto API), bcrypt password hashes |
| Server / UI state | TanStack Query 5, Zustand 5 |
| Styles | Tailwind CSS 4 |
| Communication | REST, socket.io (WebSocket), HMAC-signed webhook, graphql-yoga, gRPC (@grpc/grpc-js), SOAP (soap) |

## Requirements

- Node.js 20 or later
- Git

## Installation

```bash
git clone https://github.com/StockFacil/stockfacil-app.git
cd stockfacil-app
npm install
npm install-scripts approve prisma @prisma/client @prisma/engines protobufjs esbuild
```

Create the environment file from the example and fill in the secrets:

```bash
cp .env.example .env        # Windows: copy .env.example .env
```

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | SQLite file, `file:./dev.db` (created inside `prisma/`) |
| `SESSION_SECRET` | Random string of at least 32 characters used to sign session cookies |
| `SEED_ADMIN_PASSWORD`, `SEED_EMPLOYEE_PASSWORD` | Passwords for the demo users created by the seed |
| `WEBHOOK_SECRET` | Shared secret to sign supplier webhook calls |
| `REALTIME_URL`, `NEXT_PUBLIC_REALTIME_URL` | Address of the WebSocket server (`http://localhost:4001`) |
| `REALTIME_SECRET` | Protects the WebSocket server's publish endpoint |
| `APP_ORIGIN` | Address of the app (`http://localhost:3000`) |

Generate a random secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Create the database and load the demo data:

```bash
npx prisma migrate dev
npx prisma db seed
```

## Running the application

```bash
npm run dev
```

Open http://localhost:3000 and sign in with one of the demo users:

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@stockfacil.com` | value of `SEED_ADMIN_PASSWORD` in `.env` |
| Employee | `employee@stockfacil.com` | value of `SEED_EMPLOYEE_PASSWORD` in `.env` |

Optional services (each in its own terminal):

| Command | What it starts |
| --- | --- |
| `npm run realtime` | WebSocket server for real-time stock alerts (port 4001) |
| `npm run grpc:server` / `npm run grpc:client` | gRPC inventory service and its client (port 50051) |
| `npm run soap:server` / `npm run soap:client` | SOAP price service and its client (port 8001, WSDL at `/wsdl?wsdl`) |
| `npm run webhook:test` | Sends a signed and an unsigned supplier webhook to the running app |

## Main routes

| Route | Description | Rendering |
| --- | --- | --- |
| `/login` | Sign in | Client |
| `/` | Dashboard with indicators and real-time low stock alerts | Server shell + client data |
| `/products`, `/products/[id]` | Product list with search, filters and pagination; product detail | CSR list, SSR detail |
| `/categories` | Category management | Client |
| `/movements` | Stock movements history and registration | CSR |
| `/about` | About page | SSG |
| `/catalog` | Public catalog regenerated every 60 s | ISR |
| `/catalog/jamstack` | Prebuilt catalog that reads a public API | Jamstack |
| `/legacy/products/[id]` | Product detail with the Pages Router | SSR (`getServerSideProps`) |
| `/products/new`, `/products/[id]/edit` | Product forms (React Hook Form + Zod) | Client |
| `/design-system` | Design system catalog | Client |
| `/demo/formik`, `/demo/chakra`, `/demo/mui` | Formik form and Chakra UI / Material UI demos | Client |
| `/api/graphql` | GraphQL endpoint with GraphiQL | — |

## Project structure

```
prisma/           schema, migrations and seed
src/
  api/            fetch functions used by the browser
  app/            App Router pages and REST route handlers (src/app/api)
  components/     reusable and screen components
  config/         providers (TanStack Query)
  hook/           TanStack Query hooks, Zustand store, real-time hook
  model/          Zod schemas shared by forms and API
  modules/        realtime (WebSocket), grpc, soap and webhook test client
  pages/          Pages Router comparison page
  utils/          Prisma client, session and authorization helpers
  proxy.ts        authentication, roles and CSRF check for every request
docs/             technical documentation, tests and matrices
```

## Git workflow

- `main`: stable version. Protected; changes arrive only through pull requests from `test`.
- `test`: integration branch.
- `feature/<task>` and `docs/<topic>`: one branch per member and task, merged into `test` through a pull request.
- Commits in English following Conventional Commits (`feat`, `fix`, `chore`, `docs`, `test`, `refactor`, `style`).

## Documentation

| File | Content |
| --- | --- |
| `docs/arquitectura.md` | Architecture and technologies |
| `docs/modelo-datos.md` | Data model and ER diagram |
| `docs/auth.md` | Authentication and authorization |
| `docs/backend.md` | REST API reference |
| `docs/rendering.md` | Rendering strategies |
| `docs/communication.md` | WebSocket, Webhook, GraphQL, gRPC and SOAP |
| `docs/ui-ux.md` | Design system, dark mode, forms, library demos, accessibility and AI feature |
| `docs/matriz-owasp.md` | OWASP Top 10 security matrix |
| `docs/compliance-matrix.md` | Compliance matrix: requirement, implementation, code location and evidence |
| `docs/pruebas.md` | Test cases, results and corrective measures |
| `docs/stockfacil-api.postman_collection.json` | Postman collection to reproduce the API tests |

## Security notes

- No real credentials are stored in the repository: `.env` and the database are ignored by Git.
- Passwords are stored as bcrypt hashes; sessions use an httpOnly, sameSite=strict cookie.
- All input is validated on the server with Zod, and database access uses Prisma parameterized queries only.
- Tests were run only on local environments owned by the team.
