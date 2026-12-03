# Authentication and authorization (RF-01, RF-02)

Owner: Daniel

## How it works

1. The user signs in at `/login`. The form sends `POST /api/auth/login` with email and password.
2. The server validates the input with zod, looks up the user with Prisma and compares the password with its bcrypt hash.
3. If it matches, the server creates a session token signed with HMAC-SHA256 (`SESSION_SECRET`) and stores it in the `stockfacil_session` cookie.
4. `src/proxy.ts` runs before every request: it checks the cookie, sends anonymous users to `/login` (or answers 401 on the API) and applies the role rules.
5. `POST /api/auth/logout` deletes the cookie.

## Roles

| Action | ADMIN | EMPLOYEE |
| --- | --- | --- |
| View dashboard, products, categories, movements | Yes | Yes |
| Register stock movements | Yes | Yes |
| Create, edit or delete products and categories | Yes | No (403) |
| Open `/admin` pages | Yes | No (redirected) |

## Files

| File | Purpose |
| --- | --- |
| `src/utils/session.ts` | Creates and verifies the signed session token |
| `src/utils/auth.ts` | `getSession()` and `requireRole()` for pages and route handlers |
| `src/proxy.ts` | Protects routes, applies roles and blocks cross-site requests |
| `src/app/api/auth/login/route.ts` | Sign in |
| `src/app/api/auth/logout/route.ts` | Sign out |
| `src/app/api/auth/me/route.ts` | Returns the signed-in user |
| `src/app/login/page.tsx` | Login form |
| `src/components/LogoutButton.tsx` | Sign-out button |
| `prisma/seed.ts` | Demo users, categories and products |

## How to protect an endpoint (for the team)

```ts
import { requireRole } from "@/utils/auth";

export async function DELETE() {
  const { session, error } = await requireRole("ADMIN");
  if (error) return error; // 401 if not signed in, 403 if not ADMIN
  // ...
}
```

## Security controls covered

| Control | Implementation |
| --- | --- |
| SEG-01 Input validation | zod schema on the server in the login route |
| SEG-02 Authentication | bcrypt password hashes, signed session with 8-hour expiry, same error message for unknown email and wrong password |
| SEG-03 Authorization | Role checks in `src/proxy.ts` and `requireRole()`; denied actions return 403 |
| SEG-05 Data protection | `SESSION_SECRET` and seed passwords live in `.env`, which is not committed |
| SEG-06 Error handling | Generic error messages to the client; details only in the server log |
| SEG-07 Browser/API security | Cookie is `httpOnly`, `sameSite=strict` and `secure` in production; unsafe API requests from another origin are rejected (CSRF); redirects after login only go to pages of this site |

## Manual tests

| Case | Expected result |
| --- | --- |
| Open `/` without signing in | Redirected to `/login` |
| Sign in with a wrong password | "Invalid email or password", stays on `/login` |
| Sign in as admin | Home page shows "Administrator" |
| Sign in as employee and call `POST /api/products` | 403 |
| Call `GET /api/auth/me` without a session | 401 |
| Sign out, then press the browser's back button | Redirected to `/login` |
