import type { ReactNode } from "react";
import Link from "next/link";
import AppHeader from "@/components/AppHeader";

const demos = [
    { href: "/demo/formik", label: "Formik form" },
    { href: "/demo/chakra", label: "Chakra UI" },
    { href: "/demo/mui", label: "Material UI" },
];

// Comparative modules (Unit 1): libraries that solve the same need as the main stack
// are shown in isolated, working pages instead of being mixed into the product.
export default function DemoLayout({ children }: { children: ReactNode }) {
    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
            <AppHeader />
            <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
                <nav aria-label="Demos" className="flex flex-wrap gap-2 text-sm">
                    {demos.map((demo) => (
                        <Link
                            key={demo.href}
                            href={demo.href}
                            className="rounded-full border border-zinc-300 px-3 py-1 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                        >
                            {demo.label}
                        </Link>
                    ))}
                </nav>
                {children}
            </main>
        </div>
    );
}
