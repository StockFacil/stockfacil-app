import { cacheLife } from "next/cache";
import PublicHeader from "@/components/PublicHeader";

// SSG (Static Site Generation): "use cache" + cacheLife("max") makes Next.js
// generate this page ONCE at build time and serve the same HTML to everyone.
// (With Cache Components, "export const revalidate" is not used.)
export default async function AboutPage() {
    "use cache";
    cacheLife("max");

    const generatedAt = new Date().toLocaleString("en-US");

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
            <PublicHeader />
            <main className="mx-auto max-w-3xl space-y-8 px-6 py-10">
                <section className="space-y-3">
                    <h1 className="text-3xl font-semibold text-zinc-900 dark:text-zinc-50">About StockFacil</h1>
                    <p className="text-zinc-600 dark:text-zinc-400">
                        StockFacil is an inventory management system for a small store. It helps the team know what is
                        in stock, what is running low, and every movement that changed the inventory.
                    </p>
                </section>

                <section className="space-y-3">
                    <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Features</h2>
                    <ul className="list-disc space-y-1 pl-6 text-zinc-700 dark:text-zinc-300">
                        <li>Dashboard with total products, low stock alerts, inventory value and today&apos;s movements</li>
                        <li>Products with search, category filter, low-stock filter and pagination</li>
                        <li>Stock movements: IN, OUT and ADJUSTMENT, saved in a single transaction</li>
                        <li>Roles: ADMIN manages products and categories, EMPLOYEE registers movements</li>
                        <li>Public catalog for customers</li>
                    </ul>
                </section>

                <section className="space-y-3">
                    <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Technology</h2>
                    <p className="text-zinc-600 dark:text-zinc-400">
                        Next.js 16 (App Router with Cache Components), React 19, TanStack Query, Zustand, Prisma, SQLite
                        and Tailwind CSS.
                    </p>
                </section>

                <p className="text-xs text-zinc-400">
                    SSG · page generated at {generatedAt} (in production this stays the same until the next build)
                </p>
            </main>
        </div>
    );
}