"use client";

import Link from "next/link";
import { useDashboard } from "@/hook/useDashboard";
import StockAlertBanner from "@/components/realtime/StockAlertBanner";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export default function Dashboard() {
    const { data, isPending, isError, error, refetch } = useDashboard();

    // Loading state (required: "estados de carga y error visibles")
    if (isPending) {
        return <p className="text-zinc-500">Loading dashboard...</p>;
    }

    // Error state: shows the backend message or "Could not connect..."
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

    const cards = [
        { label: "Total products", value: data.totalProducts, alert: false },
        { label: "Low stock", value: data.lowStockCount, alert: data.lowStockCount > 0 },
        { label: "Inventory value", value: currency.format(data.inventoryValue), alert: false },
        { label: "Movements today", value: data.todayMovementsCount, alert: false },
    ];

    return (
        <div className="space-y-8">
            <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Dashboard</h1>

            {/* Real-time low stock alerts (WebSocket, RF-07) */}
            <div id="realtime-stock-alert">
                <StockAlertBanner />
            </div>

            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {cards.map((card) => (
                    <div
                        key={card.label}
                        className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
                    >
                        <p className="text-sm text-zinc-500">{card.label}</p>
                        <p
                            className={`mt-2 text-2xl font-semibold ${
                                card.alert ? "text-red-600" : "text-zinc-900 dark:text-zinc-50"
                            }`}
                        >
                            {card.value}
                        </p>
                    </div>
                ))}
            </div>

            <section>
                <h2 className="mb-3 text-lg font-semibold text-zinc-900 dark:text-zinc-50">Low stock products</h2>

                {data.lowStockProducts.length === 0 ? (
                    <p className="text-zinc-500">All products have enough stock.</p>
                ) : (
                    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                            <tr>
                                <th className="px-4 py-2">Product</th>
                                <th className="px-4 py-2">Category</th>
                                <th className="px-4 py-2">Stock</th>
                                <th className="px-4 py-2">Minimum</th>
                            </tr>
                            </thead>
                            <tbody>
                            {data.lowStockProducts.map((product) => (
                                <tr key={product.id} className="border-t border-zinc-200 dark:border-zinc-800">
                                    <td className="px-4 py-2">
                                        <Link href={`/products/${product.id}`} className="text-blue-600 hover:underline">
                                            {product.name}
                                        </Link>
                                    </td>
                                    <td className="px-4 py-2">{product.category.name}</td>
                                    <td className="px-4 py-2 font-semibold text-red-600">{product.stock}</td>
                                    <td className="px-4 py-2">{product.minStock}</td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}