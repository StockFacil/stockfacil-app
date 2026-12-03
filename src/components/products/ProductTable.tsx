"use client";

import Link from "next/link";
import { useInventoryStore } from "@/hook/useInventoryStore";
import { useProducts } from "@/hook/useProducts";
import { useCurrentUser } from "@/hook/useCurrentUser";
import { useDeleteProduct } from "@/hook/useDeleteProduct";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export default function ProductTable() {
    // Reads the active filters from the Zustand store
    const search = useInventoryStore((state) => state.search);
    const categoryId = useInventoryStore((state) => state.categoryId);
    const lowStockOnly = useInventoryStore((state) => state.lowStockOnly);
    const page = useInventoryStore((state) => state.page);
    const setPage = useInventoryStore((state) => state.setPage);

    const { data, isPending, isError, error, isFetching, refetch } = useProducts({
        search,
        categoryId,
        lowStock: lowStockOnly,
        page,
    });
    const { isAdmin } = useCurrentUser();
    const deleteMutation = useDeleteProduct();

    function handleDelete(id: number, name: string) {
        if (!window.confirm(`Delete "${name}"? Its movements will be deleted too.`)) return;
        deleteMutation.mutate(id);
    }

    if (isPending) {
        return <p className="text-zinc-500">Loading products...</p>;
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

    const totalPages = Math.max(1, data.totalPages);

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <p className="text-sm text-zinc-500">
                    {data.total} products {isFetching && "· Updating..."}
                </p>
                {/* Only ADMIN sees the create button. The form page is Juan's task. */}
                {isAdmin && (
                    <Link
                        href="/products/new"
                        className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900"
                    >
                        New product
                    </Link>
                )}
            </div>

            {deleteMutation.isError && (
                <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {deleteMutation.error.message}
                </p>
            )}

            {data.data.length === 0 ? (
                <p className="text-zinc-500">No products match the filters.</p>
            ) : (
                <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                        <tr>
                            <th className="px-4 py-2">SKU</th>
                            <th className="px-4 py-2">Name</th>
                            <th className="px-4 py-2">Category</th>
                            <th className="px-4 py-2">Price</th>
                            <th className="px-4 py-2">Stock</th>
                            {isAdmin && <th className="px-4 py-2">Actions</th>}
                        </tr>
                        </thead>
                        <tbody>
                        {data.data.map((product) => (
                            <tr key={product.id} className="border-t border-zinc-200 dark:border-zinc-800">
                                <td className="px-4 py-2 font-mono text-xs">{product.sku}</td>
                                <td className="px-4 py-2">
                                    <Link href={`/products/${product.id}`} className="text-blue-600 hover:underline">
                                        {product.name}
                                    </Link>
                                </td>
                                <td className="px-4 py-2">{product.category.name}</td>
                                <td className="px-4 py-2">{currency.format(product.price)}</td>
                                <td
                                    className={`px-4 py-2 ${product.stock < product.minStock ? "font-semibold text-red-600" : ""}`}
                                >
                                    {product.stock}
                                </td>
                                {isAdmin && (
                                    <td className="space-x-3 px-4 py-2">
                                        <Link href={`/products/${product.id}/edit`} className="text-blue-600 hover:underline">
                                            Edit
                                        </Link>
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(product.id, product.name)}
                                            disabled={deleteMutation.isPending}
                                            className="text-red-600 hover:underline disabled:opacity-50"
                                        >
                                            Delete
                                        </button>
                                    </td>
                                )}
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            )}

            <div className="flex items-center justify-between text-sm">
                <button
                    type="button"
                    onClick={() => setPage(page - 1)}
                    disabled={page <= 1}
                    className="rounded-lg border border-zinc-300 px-3 py-1 disabled:opacity-40 dark:border-zinc-700"
                >
                    Previous
                </button>
                <span className="text-zinc-600 dark:text-zinc-400">
          Page {page} of {totalPages}
        </span>
                <button
                    type="button"
                    onClick={() => setPage(page + 1)}
                    disabled={page >= totalPages}
                    className="rounded-lg border border-zinc-300 px-3 py-1 disabled:opacity-40 dark:border-zinc-700"
                >
                    Next
                </button>
            </div>
        </div>
    );
}