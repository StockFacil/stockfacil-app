"use client";

import { useInventoryStore } from "@/hook/useInventoryStore";

export default function LowStockToggle() {
    const lowStockOnly = useInventoryStore((state) => state.lowStockOnly);
    const setLowStockOnly = useInventoryStore((state) => state.setLowStockOnly);

    return (
        <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
            <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(e) => setLowStockOnly(e.target.checked)}
            />
            Low stock only
        </label>
    );
}