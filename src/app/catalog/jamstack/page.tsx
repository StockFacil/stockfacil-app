import PublicHeader from "@/components/PublicHeader";
import PublicCatalogList from "@/components/catalog/PublicCatalogList";

// Jamstack = JavaScript + APIs + Markup.
// M: this page has no server data, so Next.js prebuilds it as static HTML at build time.
// J + A: once in the browser, PublicCatalogList calls the public API /api/public/catalog.
export default function JamstackCatalogPage() {
    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
            <PublicHeader />
            <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
                <div>
                    <h1 className="text-3xl font-semibold text-zinc-900 dark:text-zinc-50">Catalog (Jamstack)</h1>
                    <p className="mt-1 text-zinc-600 dark:text-zinc-400">
                        This page is prebuilt HTML. The products are loaded in your browser from a public API.
                    </p>
                </div>
                <PublicCatalogList />
            </main>
        </div>
    );
}