"use client";

import { useInventoryStore } from "@/hook/useInventoryStore";
import { useCategories } from "@/hook/useCategories";

export default function CategoryFilter() {
    const categoryId = useInventoryStore((state) => state.categoryId);
    const setCategoryId = useInventoryStore((state) => state.setCategoryId);
    const { data: categories, isPending, isError } = useCategories();

    return (
        <select
            value={categoryId ?? ""}
            onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : null)}
            disabled={isPending}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        >
            <option value="">
                {isPending ? "Loading categories..." : isError ? "Could not load categories" : "All categories"}
            </option>
            {categories?.map((category) => (
                <option key={category.id} value={category.id}>
                    {category.name}
                </option>
            ))}
        </select>
    );
}