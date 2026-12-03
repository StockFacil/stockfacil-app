import AppHeader from "@/components/AppHeader";
import CategoryManager from "@/components/categories/CategoryManager";

// Categories: everyone can see the list; only ADMIN can create, edit and delete.
export default function CategoriesPage() {
    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
            <AppHeader />
            <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
                <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Categories</h1>
                <CategoryManager />
            </main>
        </div>
    );
}