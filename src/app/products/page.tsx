import AppHeader from "@/components/AppHeader";
import ProductSearch from "@/components/products/ProductSearch";
import CategoryFilter from "@/components/products/CategoryFilter";
import LowStockToggle from "@/components/products/LowStockToggle";
import ProductTable from "@/components/products/ProductTable";

// Products (RF-05). The filters live in the Zustand store (useInventoryStore),
// shared by the search box, the category filter, the low-stock toggle and the table.
export default function ProductsPage() {
    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
            <AppHeader />
            <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
                <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Products</h1>
                <div className="flex flex-wrap items-center gap-3">
                    <ProductSearch />
                    <CategoryFilter />
                    <LowStockToggle />
                </div>
                <ProductTable />
            </main>
        </div>
    );
}