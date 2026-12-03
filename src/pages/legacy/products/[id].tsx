import type { GetServerSideProps } from "next";
import Head from "next/head";
import Link from "next/link";
import { prisma } from "@/utils/prisma";

interface Props {
    product: {
        id: number;
        sku: string;
        name: string;
        description: string | null;
        price: number;
        stock: number;
        minStock: number;
        category: string;
    };
    renderedAt: string;
}

// Pages Router SSR: getServerSideProps runs on the server on EVERY request,
// and its result is passed as props to the page component.
// Compare with App Router (src/app/products/[id]/page.tsx), where the component
// itself is async and reads the database directly.
export const getServerSideProps: GetServerSideProps<Props> = async ({ params }) => {
    const id = Number(params?.id);
    if (!Number.isInteger(id) || id <= 0) return { notFound: true };

    const product = await prisma.product.findUnique({
        where: { id },
        include: { category: true },
    });
    if (!product) return { notFound: true };

    // Props must be plain JSON (no Date objects), so we pick only what we need
    return {
        props: {
            product: {
                id: product.id,
                sku: product.sku,
                name: product.name,
                description: product.description,
                price: product.price,
                stock: product.stock,
                minStock: product.minStock,
                category: product.category.name,
            },
            renderedAt: new Date().toLocaleTimeString("en-US"),
        },
    };
};

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export default function LegacyProductPage({ product, renderedAt }: Props) {
    const isLowStock = product.stock < product.minStock;

    return (
        <>
            <Head>
                <title>{`${product.name} · StockFacil (Pages Router)`}</title>
            </Head>
            <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
                <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
                    <Link href="/products" className="text-sm text-blue-600 hover:underline">
                        ← Back to products
                    </Link>

                    <span className="inline-block rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
            Pages Router · getServerSideProps
          </span>

                    <div>
                        <p className="font-mono text-sm text-zinc-500">{product.sku}</p>
                        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">{product.name}</h1>
                        <p className="mt-1 text-zinc-600 dark:text-zinc-400">{product.description ?? "No description"}</p>
                    </div>

                    <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
                        {[
                            { label: "Category", value: product.category },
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

                    <p className="text-xs text-zinc-400">
                        Pages Router SSR · rendered on the server at {renderedAt} (reload the page and this time changes)
                    </p>
                </main>
            </div>
        </>
    );
}