import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import AppHeader from "@/components/AppHeader";
import { prisma } from "@/utils/prisma";

// SSR (Server-Side Rendering): the product is read from the database
// on EVERY request. await connection() tells Next.js not to prerender it.
// With Cache Components, anything that reads the database goes inside <Suspense>.
export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
            <AppHeader />
            <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
                <Link href="/products" className="text-sm text-blue-600 hover:underline">
                    ← Back to products
                </Link>
                <Suspense fallback={<p className="text-zinc-500">Loading product...</p>}>
                    <ProductDetail params={params} />
                </Suspense>
            </main>
        </div>
    );
}

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

async function ProductDetail({ params }: { params: Promise<{ id: string }> }) {
    await connection(); // render at request time (SSR)

    const { id } = await params; // in Next.js 16, params is a Promise
    const productId = Number(id);
    if (!Number.isInteger(productId) || productId <= 0) notFound();

    const product = await prisma.product.findUnique({
        where: { id: productId },
        include: {
            category: true,
            movements: {
                include: { user: { select: { name: true } } },
                orderBy: { createdAt: "desc" },
                take: 5,
            },
        },
    });
    if (!product) notFound();

    const isLowStock = product.stock < product.minStock;
    const renderedAt = new Date().toLocaleTimeString("en-US");

    return (
        <article className="space-y-6">
            <div>
                <p className="font-mono text-sm text-zinc-500">{product.sku}</p>
                <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">{product.name}</h1>
                <p className="mt-1 text-zinc-600 dark:text-zinc-400">{product.description ?? "No description"}</p>
            </div>

            <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {[
                    { label: "Category", value: product.category.name },
                    { label: "Price", value: currency.format(product.price) },
                    { label: "Stock", value: product.stock },
                    { label: "Minimum stock", value: product.minStock },
                ].map((item) => (
                    <div
                        key={item.label}
                        className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
                    >
                        <dt className="text-sm text-zinc-500">{item.label}</dt>
                        <dd
                            className={`mt-1 text-lg font-semibold ${
                                item.label === "Stock" && isLowStock ? "text-red-600" : "text-zinc-900 dark:text-zinc-50"
                            }`}
                        >
                            {item.value}
                        </dd>
                    </div>
                ))}
            </dl>

            <section>
                <h2 className="mb-3 text-lg font-semibold text-zinc-900 dark:text-zinc-50">Last movements</h2>
                {product.movements.length === 0 ? (
                    <p className="text-zinc-500">No movements yet.</p>
                ) : (
                    <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white text-sm dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
                        {product.movements.map((movement) => (
                            <li key={movement.id} className="flex justify-between px-4 py-2">
                <span>
                  {movement.type} · {movement.quantity} {movement.reason && `· ${movement.reason}`}
                </span>
                                <span className="text-zinc-500">
                  {movement.user.name} · {movement.createdAt.toLocaleString("en-US")}
                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <p className="text-xs text-zinc-400">
                SSR · rendered on the server at {renderedAt} (reload the page and this time changes)
            </p>
        </article>
    );
}