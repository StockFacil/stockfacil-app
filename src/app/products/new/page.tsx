import AppHeader from "@/components/AppHeader";
import ProductForm from "@/components/forms/ProductForm";

// Create product (ADMIN). The API rejects the request with 403 for an EMPLOYEE.
export default function NewProductPage() {
    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
            <AppHeader />
            <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
                <ProductForm />
            </main>
        </div>
    );
}
