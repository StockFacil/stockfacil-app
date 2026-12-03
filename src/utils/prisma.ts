import path from "node:path";
import { PrismaClient } from "@/generated/prisma/client";

// SQLite relative paths ("file:./dev.db") are resolved against the prisma folder,
// so the app finds the same database that "prisma migrate" created.
function resolveDatabaseUrl(): string | undefined {
  const url = process.env.DATABASE_URL;
  if (url?.startsWith("file:./")) {
    return `file:${path.join(process.cwd(), "prisma", url.slice("file:./".length))}`;
  }
  return url;
}

// Reuse a single PrismaClient instance during development
// to avoid opening too many connections on hot reload.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: resolveDatabaseUrl(),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
