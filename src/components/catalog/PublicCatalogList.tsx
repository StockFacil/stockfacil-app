"use client";

import { useQuery } from "@tanstack/react-query";
import { getPublicCatalog } from "@/api/catalog";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

// The "J + A" of Jamstack: JavaScript in the browser calls the public API.
export default function PublicCatalogList() {
    const { data, isPending, isError, error, refetch, dataUpdatedAt } = useQuery({
        queryKey: ["public-catalog"],
        queryFn: getPublicCatalog,
    });

    if (isPending) {
        return <p className="text-zinc-500">Loading products from /api/public/catalog...</p>;
    }

    if (isError) {
        return (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
                <p>{error.message}</p>
                <button type="button" onClick={() => refetch()} className="mt-2 text-sm font-medium underline">
                    Try again
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.map((product) => (
                    <div
                        key={product.id}
                        className="space-y-2 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
                    >
                        <p className="text-xs uppercase tracking-wide text-zinc-500">{product.category}</p>
                        <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">{product.name}</h2>
                        <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">{currency.format(product.price)}</p>
                        <p className={`text-sm ${product.inStock ? "text-green-700" : "text-red-600"}`}>
                            {product.inStock ? "In stock" : "Out of stock"}
                        </p>
                    </div>
                ))}
            </div>
            <p className="text-xs text-zinc-400">
                Jamstack · data fetched in the browser at {new Date(dataUpdatedAt).toLocaleTimeString("en-US")}
            </p>
        </div>
    );
}