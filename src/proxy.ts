import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/utils/session";

// Next.js 16 renamed "middleware" to "proxy". It runs before every matched request.

// Pages and endpoints anyone can open without signing in.
const PUBLIC_PATHS = ["/login", "/about", "/catalog", "/api/auth/login", "/api/webhooks", "/api/public"];

// Pages only an ADMIN can open.
const ADMIN_ONLY_PAGES = ["/admin"];

// Endpoints where only an ADMIN can create, update or delete (RF-02).
// An EMPLOYEE can still read them (GET) and can register movements.
const ADMIN_ONLY_WRITE_APIS = ["/api/products", "/api/categories", "/api/users"];

const UNSAFE_METHODS = ["POST", "PUT", "PATCH", "DELETE"];

function matchesAny(pathname: string, prefixes: string[]): boolean {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");
  const isUnsafe = UNSAFE_METHODS.includes(request.method);

  // SEG-07 (CSRF): a request that changes data must come from our own site.
  // Webhooks are called by external services and are protected by their own signature.
  if (isApi && isUnsafe && !matchesAny(pathname, ["/api/webhooks"])) {
    const origin = request.headers.get("origin");
    if (origin && origin !== request.nextUrl.origin) {
      return jsonError("Cross-site request blocked", 403);
    }
  }

  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);

  // A signed-in user who opens /login goes straight to the home page.
  if (pathname === "/login" && session) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (matchesAny(pathname, PUBLIC_PATHS)) {
    return NextResponse.next();
  }

  // RF-01 / SEG-03: everything else requires a valid session.
  if (!session) {
    if (isApi) return jsonError("Authentication required", 401);
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // RF-02 / SEG-03: role-based access.
  if (session.role !== "ADMIN") {
    if (isApi && isUnsafe && matchesAny(pathname, ADMIN_ONLY_WRITE_APIS)) {
      return jsonError("You do not have permission to perform this action", 403);
    }
    if (!isApi && matchesAny(pathname, ADMIN_ONLY_PAGES)) {
      return NextResponse.redirect(new URL("/?denied=1", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  // Run on everything except Next.js internals and static files.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
