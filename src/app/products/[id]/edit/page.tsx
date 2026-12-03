import { Suspense } from "react";
import AppHeader from "@/components/AppHeader";
import EditProduct from "@/components/forms/EditProduct";

// Edit product (ADMIN). The id is read in the client component with useParams().
export default function EditProductPage() {
    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
            <AppHeader />
            <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
                {/* Route params are request data: keep them inside <Suspense> (Cache Components) */}
                <Suspense fallback={<p className="text-zinc-500">Loading...</p>}>
                    <EditProduct />
                </Suspense>
            </main>
        </div>
    );
}
