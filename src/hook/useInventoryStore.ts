import { create } from "zustand";

interface InventoryFilters {
    search: string;
    categoryId: number | null;
    page: number;
    lowStockOnly: boolean;
}

interface InventoryState extends InventoryFilters {
    setSearch: (search: string) => void;
    setCategoryId: (categoryId: number | null) => void;
    setLowStockOnly: (lowStockOnly: boolean) => void;
    setPage: (page: number) => void;
    resetFilters: () => void;
}

const initialFilters: InventoryFilters = {
    search: "",
    categoryId: null,
    page: 1,
    lowStockOnly: false,
};

export const useInventoryStore = create<InventoryState>()((set) => ({
    ...initialFilters,
    // Changing a filter goes back to page 1 (otherwise you could stay on page 5 of 2)
    setSearch: (search) => set({ search, page: 1 }),
    setCategoryId: (categoryId) => set({ categoryId, page: 1 }),
    setLowStockOnly: (lowStockOnly) => set({ lowStockOnly, page: 1 }),
    setPage: (page) => set({ page }),
    resetFilters: () => set(initialFilters),
}));