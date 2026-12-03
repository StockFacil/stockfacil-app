"use client";

// CSR (Client-Side Rendering): this whole page runs in the browser.
// The server only sends the JS; the data is fetched from the browser with TanStack Query.

import { useState } from "react";
import { useMovements } from "@/hook/useMovements";
import type { MovementType } from "@/api/movements";
import MovementForm from "@/components/movements/MovementForm";

const typeStyles: Record<MovementType, string> = {
    IN: "bg-green-100 text-green-700",
    OUT: "bg-red-100 text-red-700",
    ADJUSTMENT: "bg-amber-100 text-amber-700",
};

export default function MovementsPage() {
    const [type, setType] = useState<MovementType | "">("");
    const [page, setPage] = useState(1);

    const { data, isPending, isError, error, isFetching, refetch } = useMovements({
        type: type || undefined,
        page,
    });

    return (
        <>
            <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Movements</h1>

            <MovementForm />

            <section className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                        History {isFetching && <span className="text-sm font-normal text-zinc-500">· Updating...</span>}
                    </h2>
                    <select
                        value={type}
                        onChange={(e) => {
                            setType(e.target.value as MovementType | "");
                            setPage(1);
                        }}
                        className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                    >
                        <option value="">All types</option>
                        <option value="IN">IN</option>
                        <option value="OUT">OUT</option>
                        <option value="ADJUSTMENT">ADJUSTMENT</option>
                    </select>
                </div>

                {isPending ? (
                    <p className="text-zinc-500">Loading movements...</p>
                ) : isError ? (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
                        <p>{error.message}</p>
                        <button type="button" onClick={() => refetch()} className="mt-2 text-sm font-medium underline">
                            Try again
                        </button>
                    </div>
                ) : data.data.length === 0 ? (
                    <p className="text-zinc-500">No movements yet.</p>
                ) : (
                    <>
                        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                                <tr>
                                    <th className="px-4 py-2">Date</th>
                                    <th className="px-4 py-2">Product</th>
                                    <th className="px-4 py-2">Type</th>
                                    <th className="px-4 py-2">Quantity</th>
                                    <th className="px-4 py-2">Reason</th>
                                    <th className="px-4 py-2">User</th>
                                </tr>
                                </thead>
                                <tbody>
                                {data.data.map((movement) => (
                                    <tr key={movement.id} className="border-t border-zinc-200 dark:border-zinc-800">
                                        <td className="px-4 py-2">{new Date(movement.createdAt).toLocaleString()}</td>
                                        <td className="px-4 py-2">{movement.product.name}</td>
                                        <td className="px-4 py-2">
                        <span className={`rounded px-2 py-0.5 text-xs font-medium ${typeStyles[movement.type]}`}>
                          {movement.type}
                        </span>
                                        </td>
                                        <td className="px-4 py-2">{movement.quantity}</td>
                                        <td className="px-4 py-2 text-zinc-500">{movement.reason ?? "—"}</td>
                                        <td className="px-4 py-2">{movement.user.name}</td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>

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
                Page {page} of {Math.max(1, data.totalPages)}
              </span>
                            <button
                                type="button"
                                onClick={() => setPage(page + 1)}
                                disabled={page >= data.totalPages}
                                className="rounded-lg border border-zinc-300 px-3 py-1 disabled:opacity-40 dark:border-zinc-700"
                            >
                                Next
                            </button>
                        </div>
                    </>
                )}
            </section>
        </>
    );
}