import { Suspense } from "react";
import { cacheLife } from "next/cache";
import PublicHeader from "@/components/PublicHeader";
import { prisma } from "@/utils/prisma";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

// ISR (Incremental Static Regeneration): the cached part uses "use cache" +
// cacheLife with revalidate: 60. The page is static, but Next.js regenerates it
// in the background at most once every 60 seconds, without a new build.
// It is public: inside "use cache" we cannot read cookies or the session.
export default function CatalogPage() {
    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
            <PublicHeader />
            <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
                <Suspense fallback={<p className="text-zinc-500">Loading catalog...</p>}>
                    <CatalogContent />
                </Suspense>
            </main>
        </div>
    );
}

async function CatalogContent() {
    "use cache";
    cacheLife({ stale: 60, revalidate: 60, expire: 3600 });

    const products = await prisma.product.findMany({
        include: { category: true },
        orderBy: [{ category: { name: "asc" } }, { name: "asc" }],
    });
    const generatedAt = new Date().toLocaleTimeString("en-US");

    return (
        <>
            <div>
                <h1 className="text-3xl font-semibold text-zinc-900 dark:text-zinc-50">Our catalog</h1>
                <p className="mt-1 text-zinc-600 dark:text-zinc-400">{products.length} products available in the store.</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((product) => (
                    <div
                        key={product.id}
                        className="space-y-2 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
                    >
                        <p className="text-xs uppercase tracking-wide text-zinc-500">{product.category.name}</p>
                        <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">{product.name}</h2>
                        <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">{currency.format(product.price)}</p>
                        <p className={`text-sm ${product.stock > 0 ? "text-green-700" : "text-red-600"}`}>
                            {product.stock > 0 ? `In stock (${product.stock})` : "Out of stock"}
                        </p>
                    </div>
                ))}
            </div>

            <p className="text-xs text-zinc-400">
                ISR · generated at {generatedAt} · regenerated at most every 60 seconds
            </p>
        </>
    );
}