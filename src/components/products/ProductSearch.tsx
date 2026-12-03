"use client";

import { useInventoryStore } from "@/hook/useInventoryStore";

export default function ProductSearch() {
    const search = useInventoryStore((state) => state.search);
    const setSearch = useInventoryStore((state) => state.setSearch);

    return (
        <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or SKU..."
            className="w-64 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        />
    );
}