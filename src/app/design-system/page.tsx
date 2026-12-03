import AppHeader from "@/components/AppHeader";
import DesignSystemCatalog from "@/storybook/DesignSystemCatalog";

// Design System catalog (Unit 5): tokens and reusable components with all their states.
export default function DesignSystemPage() {
    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
            <AppHeader />
            <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
                <div>
                    <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Design system</h1>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Components from <code>src/components/ui</code>. Library demos:{" "}
                        <a href="/demo/formik" className="text-brand-600 underline dark:text-brand-400">Formik</a>,{" "}
                        <a href="/demo/chakra" className="text-brand-600 underline dark:text-brand-400">Chakra UI</a>,{" "}
                        <a href="/demo/mui" className="text-brand-600 underline dark:text-brand-400">Material UI</a>.
                    </p>
                </div>
                <DesignSystemCatalog />
            </main>
        </div>
    );
}
