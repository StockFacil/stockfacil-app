"use client";

import { useState, type FormEvent } from "react";
import { useProducts } from "@/hook/useProducts";
import { useCreateMovement } from "@/hook/useCreateMovement";
import type { MovementType } from "@/api/movements";

const inputClass =
    "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900";

export default function MovementForm() {
    // Products for the select (the API allows up to 50 per page)
    const { data: products, isPending: loadingProducts } = useProducts({ limit: 50 });
    const createMovement = useCreateMovement();

    const [productId, setProductId] = useState("");
    const [type, setType] = useState<MovementType>("IN");
    const [quantity, setQuantity] = useState("1");
    const [reason, setReason] = useState("");

    function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        createMovement.mutate(
            {
                productId: Number(productId),
                type,
                quantity: Number(quantity),
                reason: reason.trim() || undefined,
            },
            {
                onSuccess: () => {
                    setQuantity("1");
                    setReason("");
                },
            },
        );
    }

    return (
        <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
        >
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Register a movement</h2>

            <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-1 text-sm">
                    <span>Product</span>
                    <select required value={productId} onChange={(e) => setProductId(e.target.value)} className={inputClass}>
                        <option value="">{loadingProducts ? "Loading products..." : "Select a product"}</option>
                        {products?.data.map((product) => (
                            <option key={product.id} value={product.id}>
                                {product.name} (stock: {product.stock})
                            </option>
                        ))}
                    </select>
                </label>

                <label className="space-y-1 text-sm">
                    <span>Type</span>
                    <select value={type} onChange={(e) => setType(e.target.value as MovementType)} className={inputClass}>
                        <option value="IN">IN (add stock)</option>
                        <option value="OUT">OUT (remove stock)</option>
                        <option value="ADJUSTMENT">ADJUSTMENT (set new stock)</option>
                    </select>
                </label>

                <label className="space-y-1 text-sm">
                    <span>{type === "ADJUSTMENT" ? "New stock" : "Quantity"}</span>
                    <input
                        type="number"
                        min={type === "ADJUSTMENT" ? 0 : 1}
                        required
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        className={inputClass}
                    />
                </label>

                <label className="space-y-1 text-sm">
                    <span>Reason (optional)</span>
                    <input
                        type="text"
                        maxLength={300}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="e.g. Supplier delivery"
                        className={inputClass}
                    />
                </label>
            </div>

            {createMovement.isError && (
                <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {createMovement.error.message}
                </p>
            )}
            {createMovement.isSuccess && (
                <p className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                    Movement registered. New stock of {createMovement.data.product.name}: {createMovement.data.product.stock}
                </p>
            )}

            <button
                type="submit"
                disabled={createMovement.isPending}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900"
            >
                {createMovement.isPending ? "Saving..." : "Register movement"}
            </button>
        </form>
    );
}